"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faIdBadge, faSpinner, faUser, faLock, faImage, faTrash } from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "@/contexts/AuthContext";
import { usersService } from "@/features/users/users.service";
import { uploadFileToStorage } from "@/features/storage/storage.service";
import { getApiErrorMessage } from "@/services/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RoleGuard } from "@/components/auth/RoleGuard";
import {
  clearStoredProfileAvatar,
  getStoredProfileAvatar,
  setStoredProfileAvatar } from
"@/utils/profile-avatar-storage";
import { publicMediaSrc } from "@/lib/media-url";

const MAX_AVATAR_BYTES = 8 * 1024 * 1024;

function pickRemoteAvatarUrl(u: unknown): string | undefined {
  if (!u || typeof u !== "object") return undefined;
  const o = u as Record<string, unknown>;
  const raw = o.avatar ?? o.avatarUrl ?? o.profileImageUrl ?? o.photoUrl;
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  const s = raw.trim();
  if (s.startsWith("http://") || s.startsWith("https://")) return s;
  if (/^(profiles|galleries|media)\//i.test(s)) return s;
  return undefined;
}


function normalizeProfileRecord(raw: unknown): {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatarHttp?: string;
} {
  const o = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const str = (v: unknown) => typeof v === "string" ? v.trim() : "";
  const pick = (...vals: unknown[]) => {
    for (const v of vals) {
      const s = str(v);
      if (s) return s;
    }
    return "";
  };
  const id = pick(o._id, o.id);
  const firstName = pick(o.firstName, o.first_name, o.givenName);
  const lastName = pick(o.lastName, o.last_name, o.familyName);
  const email = pick(o.email);
  const avatarHttp = pickRemoteAvatarUrl(o);
  return { id, firstName, lastName, email, avatarHttp };
}

export default function AccountProfilePage() {
  const { auth } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  type ProfileTab = "info" | "avatar" | "security";
  const tab = useMemo<ProfileTab>(() => {
    const raw = searchParams.get("tab");
    if (raw === "avatar" || raw === "security" || raw === "info") return raw;
    return "info";
  }, [searchParams]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profileId, setProfileId] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const [profileLoading, setProfileLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [inlineMessage, setInlineMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const applyProfile = useCallback((raw: unknown, fallbackId: string) => {
    const n = normalizeProfileRecord(raw);
    setProfileId(n.id || fallbackId);
    setFirstName(n.firstName);
    setLastName(n.lastName);
    setEmail(n.email);
    if (n.avatarHttp) setAvatarPreview(n.avatarHttp);
  }, []);


  useEffect(() => {
    if (!auth.user?.id) return;
    setProfileId((prev) => prev || auth.user!.id);
  }, [auth.user?.id]);


  useEffect(() => {
    if (!auth.user || !profileLoading) return;
    setProfileId((id) => id || auth.user!.id);
    setEmail(auth.user.email ?? "");
    setFirstName(auth.user.firstName ?? "");
    setLastName(auth.user.lastName ?? "");
  }, [auth.user, profileLoading]);

  useEffect(() => {
    const fetchProfile = async () => {
      setProfileLoading(true);
      setError(null);
      setAvatarPreview(null);
      try {
        const me = await usersService.getCurrentUser();
        applyProfile(me, String((me as {_id?: string;})._id ?? ""));
      } catch {
        if (auth.user?.id) {
          try {
            const profile = await usersService.getUserById(auth.user.id);
            applyProfile(profile, profile._id);
          } catch {
            applyProfile(
              {
                _id: auth.user.id,
                id: auth.user.id,
                firstName: auth.user.firstName,
                lastName: auth.user.lastName,
                email: auth.user.email
              },
              auth.user.id
            );
          }
        }
      } finally {
        setProfileLoading(false);
      }
    };

    void fetchProfile();
  }, [auth.user?.id, applyProfile]);

  useEffect(() => {
    if (!profileId) return;
    const stored = getStoredProfileAvatar(profileId);
    if (stored && stored.startsWith("data:")) {
      setAvatarPreview(stored);
    }
  }, [profileId]);

  const onPickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setError("Image must be 8MB or smaller.");
      return;
    }
    setError(null);
    setInlineMessage(null);
    setUploadingAvatar(true);
    try {
      const { url } = await uploadFileToStorage(file, "profiles");
      setAvatarPreview(url);
      if (profileId) clearStoredProfileAvatar(profileId);
      if (profileId) {
        try {
          await usersService.updateProfileUser(profileId, { avatar: url });
          setInlineMessage("Photo uploaded and saved to your profile.");
          setError(null);
        } catch {
          setInlineMessage("Uploaded to storage — press Save profile to store the link in your account.");
        }
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Upload failed — check Minio and API /storage/upload."));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const clearAvatar = async () => {
    setAvatarPreview(null);
    if (profileId) clearStoredProfileAvatar(profileId);
    setError(null);
    if (!profileId) return;
    try {
      await usersService.updateProfileUser(profileId, { avatar: "" });
      setInlineMessage("Profile photo removed.");
    } catch {
      setInlineMessage("Photo cleared here — press Save profile to update your account.");
    }
  };

  const handleProfileSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!profileId) {
      setError("Unable to determine current user profile id.");
      return;
    }

    setSavingProfile(true);
    setError(null);

    try {
      const data: Record<string, unknown> = {
        firstName,
        lastName,
        email
      };
      if (avatarPreview?.startsWith("http://") || avatarPreview?.startsWith("https://")) {
        data.avatar = avatarPreview;
      } else if (!avatarPreview) {
        data.avatar = "";
      }

      await usersService.updateProfileUser(profileId, data);

      if (avatarPreview && avatarPreview.startsWith("data:")) {
        setStoredProfileAvatar(profileId, avatarPreview);
      } else if (!avatarPreview && profileId) {
        clearStoredProfileAvatar(profileId);
      }

      setInlineMessage("Profile updated successfully.");
    } catch {
      try {
        await usersService.updateUser(profileId, { email });
        if (avatarPreview && avatarPreview.startsWith("data:")) {
          setStoredProfileAvatar(profileId, avatarPreview);
        }
        setInlineMessage("Profile partially updated. Name fields may require API support.");
      } catch {
        if (avatarPreview && avatarPreview.startsWith("data:")) {
          setStoredProfileAvatar(profileId, avatarPreview);
          setInlineMessage("Photo saved on this device. Profile API update failed.");
        } else if (avatarPreview?.startsWith("http")) {
          setInlineMessage("Photo is on storage; profile fields may require API support.");
        } else {
          setError("Failed to update profile.");
        }
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!profileId) {
      setError("Unable to determine current user profile id.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Password confirmation does not match.");
      return;
    }

    setSavingPassword(true);
    setError(null);

    try {
      await usersService.updatePassword(profileId, newPassword);
      setInlineMessage("Password updated successfully.");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setError("Failed to update password.");
    } finally {
      setSavingPassword(false);
    }
  };

  const showBusy = profileLoading || savingProfile || savingPassword || uploadingAvatar;
  const switchTab = (next: ProfileTab) => {
    router.replace(`/account/profile?tab=${next}`);
  };

  return (
    <RoleGuard route="/account/profile">
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <FontAwesomeIcon icon={faIdBadge} className="w-6 h-6 text-primary" />
            <h1 className="text-4xl font-headline font-black tracking-tighter uppercase">Profile</h1>
          </div>
          <p className="text-neutral-400 font-body text-sm tracking-wide">
            Your TitanOS account details and security credentials.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-outline-variant/30 pb-4">
          {(["info", "avatar", "security"] as const).map((t) => (
            <Button
              key={t}
              type="button"
              variant={tab === t ? "default" : "outline"}
              className="rounded-none text-[10px] uppercase tracking-widest"
              onClick={() => switchTab(t)}
            >
              {t === "info" ? "Profile Info" : t === "avatar" ? "Profile Avatar" : "Profile Security"}
            </Button>
          ))}
        </div>

        {profileLoading ?
        <div className="flex items-center gap-3 text-neutral-400 text-xs uppercase tracking-widest">
            <FontAwesomeIcon icon={faSpinner} className="w-4 h-4 animate-spin text-primary" />
            Syncing profile from server…
          </div> :
        null}

        {error ?
        <div className="border border-error/30 bg-error/5 text-error text-xs uppercase tracking-widest p-4">{error}</div> :
        null}

        {inlineMessage ?
        <div className="border border-primary/25 bg-primary/10 px-4 py-3 text-[10px] uppercase tracking-[0.2em] text-primary">
            {inlineMessage}
          </div> :
        null}

        <>
            {(tab === "info" || tab === "avatar") ? (
            <form onSubmit={handleProfileSubmit} className="glass-panel bg-surface-container-low/80 border border-outline-variant/30 p-6 space-y-4">
              <p className="text-[10px] uppercase tracking-widest text-neutral-500">
                {tab === "info" ? "Profile information" : "Profile photo"}
              </p>
              {tab === "info" ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                    id="profile-first"
                    label="First Name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First name"
                    autoComplete="given-name" />
                  
                    <Input
                    id="profile-last"
                    label="Last Name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Last name"
                    autoComplete="family-name" />
                  
                  </div>
                  <Input
                  id="profile-email"
                  label="Email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email" />
                </>
              ) : null}
            

              {tab === "avatar" ? <div>
                <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">Profile photo</label>
                <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="sr-only"
                aria-hidden
                onChange={onPickFile} />
              
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="h-24 w-24 shrink-0 border border-outline-variant/40 bg-black/20 overflow-hidden flex items-center justify-center">
                    {avatarPreview ?

                  <img
                    src={publicMediaSrc(avatarPreview) ?? avatarPreview}
                    alt=""
                    className="h-full w-full object-cover" /> :


                  <FontAwesomeIcon icon={faUser} className="w-10 h-10 text-neutral-600" />
                  }
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                    type="button"
                    variant="outline"
                    className="rounded-none text-xs uppercase tracking-widest"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={showBusy}>
                    
                      {uploadingAvatar ?
                    <>
                          <FontAwesomeIcon icon={faSpinner} className="w-3 h-3 mr-2 animate-spin" />
                          Uploading…
                        </> :

                    <>
                          <FontAwesomeIcon icon={faImage} className="w-3 h-3 mr-2" />
                          Upload photo
                        </>
                    }
                    </Button>
                    {avatarPreview ?
                  <Button
                    type="button"
                    variant="ghost"
                    className="rounded-none text-xs uppercase tracking-widest text-neutral-500"
                    onClick={() => void clearAvatar()}
                    disabled={showBusy}>
                    
                        <FontAwesomeIcon icon={faTrash} className="w-3 h-3 mr-2" />
                        Remove
                      </Button> :
                  null}
                  </div>
                </div>
                <p className="text-[10px] text-neutral-500 mt-2 tracking-wide">
                  JPG, PNG, or WebP. Max 8MB. Upload stores the file in Minio (<span className="font-mono">profiles</span>) and
                  saves the URL in the user record (<span className="font-mono">avatar</span> field). Images load via the API (
                  <span className="font-mono">GET /api/storage/public/file</span>) when the Minio bucket is private.
                </p>
              </div> : null}

              <div className="flex justify-end">
                <Button
                type="submit"
                disabled={savingProfile}
                className="rounded-none bg-gradient-to-r from-primary-container to-on-primary-fixed-variant text-on-primary uppercase tracking-widest text-xs">
                
                  {savingProfile ?
                <>
                      <FontAwesomeIcon icon={faSpinner} className="w-3 h-3 animate-spin mr-2" />
                      Saving…
                    </> :

                <>
                      <FontAwesomeIcon icon={faUser} className="w-3 h-3 mr-2" />
                      Save Profile
                    </>
                }
                </Button>
              </div>
            </form>
            ) : null}

            {tab === "security" ? (
            <form onSubmit={handlePasswordSubmit} className="glass-panel bg-surface-container-low/80 border border-outline-variant/30 p-6 space-y-4">
              <p className="text-[10px] uppercase tracking-widest text-neutral-500">Password</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                label="New Password"
                type="password"
                minLength={8}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                autoComplete="new-password" />
              
                <Input
                label="Confirm Password"
                type="password"
                minLength={8}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                autoComplete="new-password" />
              
              </div>
              <div className="flex justify-end">
                <Button
                type="submit"
                disabled={savingPassword}
                className="rounded-none bg-gradient-to-r from-primary-container to-on-primary-fixed-variant text-on-primary uppercase tracking-widest text-xs">
                
                  {savingPassword ?
                <>
                      <FontAwesomeIcon icon={faSpinner} className="w-3 h-3 animate-spin mr-2" />
                      Updating…
                    </> :

                <>
                      <FontAwesomeIcon icon={faLock} className="w-3 h-3 mr-2" />
                      Update Password
                    </>
                }
                </Button>
              </div>
            </form>
            ) : null}
        </>
      </div>
    </RoleGuard>);

}
