"use client";

import { useEffect, useMemo, useState } from "react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUserGear, faPlus, faTrash, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { UserDocument } from "@/features/users/users.types";
import { useUsers } from "@/contexts/UsersContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { DataTable, TableCell, TableHeadRow, TableHeaderCell } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { confirmAction, notifyError, notifySuccess } from "@/utils/alerts";
import { RowEditDelete } from "@/components/dashboard/RowEditDelete";
import {
  DashboardPreviewHost,
  toPreviewRecord,
  type DashboardPreviewState } from
"@/components/dashboard/RecordPreviewModal";
import { DashboardIconButton } from "@/components/dashboard/DashboardIconButton";
import { DashboardStatLine } from "@/components/dashboard/DashboardStatLine";
import { dashboardSelectClassName } from "@/lib/dashboard-field-classes";
import { matchesAdminSearch } from "@/lib/admin-table-search";
import { AdminTableSection, AdminTableToolbar } from "@/components/dashboard/AdminTableToolbar";
import { invalidateDashboardNavCountsCache } from "@/lib/dashboard-nav-counts";
import { sortRows, compareText, compareBool, type SortDirection } from "@/lib/sort-utils";

type UserSortKey = "name" | "email" | "role" | "active";

export default function UsersPage() {
  const { usersState, fetchUsers, createUser, updateUser, updateUserPassword, deleteUser } = useUsers();
  const { users, pagination, isLoading, error } = usersState;

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | "ADMIN" | "USER">("ALL");
  const [page, setPage] = useState(1);
  const limit = 5;
  const [sortKey, setSortKey] = useState<UserSortKey>("name");
  const [dir, setDir] = useState<SortDirection>("asc");

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"ADMIN" | "USER">("USER");
  const [createOpen, setCreateOpen] = useState(false);
  const [isSubmittingCreate, setIsSubmittingCreate] = useState(false);
  const [editTarget, setEditTarget] = useState<UserDocument | null>(null);
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);
  const [editPassword, setEditPassword] = useState("");
  const [preview, setPreview] = useState<DashboardPreviewState>(null);

  useEffect(() => {
    void fetchUsers({
      page: 1,
      limit: 200,
      filters: roleFilter === "ALL" ? undefined : { role: roleFilter }
    });
  }, [fetchUsers, roleFilter]);

  const filteredUsers = useMemo(
    () =>
    users.filter((item) =>
    matchesAdminSearch(
      search,
      item.firstName,
      item.lastName,
      `${item.firstName ?? ""} ${item.lastName ?? ""}`,
      item.email
    )
    ),
    [users, search]
  );

  const sortedFilteredUsers = useMemo(
    () =>
    sortRows(filteredUsers, sortKey, dir, {
      name: (a, b) =>
      compareText(
        `${a.firstName ?? ""} ${a.lastName ?? ""}`,
        `${b.firstName ?? ""} ${b.lastName ?? ""}`
      ),
      email: (a, b) => compareText(a.email, b.email),
      role: (a, b) => compareText(a.role, b.role),
      active: (a, b) => compareBool(a.isActive !== false, b.isActive !== false)
    }),
    [filteredUsers, sortKey, dir]
  );

  const totalPages = Math.max(1, Math.ceil(sortedFilteredUsers.length / limit));
  const pagedUsers = useMemo(
    () => sortedFilteredUsers.slice((page - 1) * limit, page * limit),
    [sortedFilteredUsers, page, limit]
  );

  useEffect(() => {
    setPage((prev) => Math.min(prev, totalPages));
  }, [totalPages]);

  useEffect(() => {
    setPage(1);
  }, [sortKey, dir]);

  const resetCreateForm = () => {
    setFirstName("");
    setLastName("");
    setEmail("");
    setPassword("");
    setRole("USER");
  };

  const closeCreateModal = () => {
    setCreateOpen(false);
    resetCreateForm();
  };

  const handleCreateUser = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmittingCreate(true);
    const result = await createUser({ firstName, lastName, email, password, role });
    setIsSubmittingCreate(false);
    if (!result.success) {
      await notifyError("Create failed", result.error ?? "Failed to create user.");
      return;
    }
    await notifySuccess("User created");
    invalidateDashboardNavCountsCache();
    closeCreateModal();
  };

  const deleteUserRow = async (user: UserDocument) => {
    const confirmed = await confirmAction({
      title: "Delete this user account?",
      text: "This account will be removed permanently.",
      confirmButtonText: "Delete account"
    });
    if (!confirmed) return;

    const result = await deleteUser(user._id);
    if (!result.success) {
      await notifyError("Delete failed", result.error ?? "Failed to delete user.");
      return;
    }
    if (editTarget?._id === user._id) {
      setEditTarget(null);
    }
    await notifySuccess("User deleted");
    invalidateDashboardNavCountsCache();
  };

  const handleEditSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editTarget) return;
    setIsSubmittingEdit(true);
    const result = await updateUser(editTarget._id, {
      firstName: editTarget.firstName,
      lastName: editTarget.lastName,
      email: editTarget.email,
      role: editTarget.role,
      isActive: editTarget.isActive
    });
    if (!result.success) {
      await notifyError("Update failed", result.error ?? "Failed to update user.");
      setIsSubmittingEdit(false);
      return;
    }
    if (editPassword.trim()) {
      const passResult = await updateUserPassword(editTarget._id, editPassword.trim());
      if (!passResult.success) {
        await notifyError("Password update failed", passResult.error ?? "Failed to update password.");
        setIsSubmittingEdit(false);
        return;
      }
    }
    await notifySuccess("User updated");
    invalidateDashboardNavCountsCache();
    setEditTarget(null);
    setEditPassword("");
    setIsSubmittingEdit(false);
  };

  return (
    <RoleGuard route="/dashboard/users">
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <FontAwesomeIcon icon={faUserGear} className="w-6 h-6 text-primary" />
              <h1 className="text-4xl font-headline font-black tracking-tighter uppercase">Users</h1>
            </div>
            <p className="text-neutral-400 font-body text-sm tracking-wide">
              Manage platform accounts and role assignments.
            </p>
            <DashboardStatLine label="Total users" value={pagination.total} />
          </div>
        </div>

        <AdminTableSection
          toolbar={
          <AdminTableToolbar
            searchValue={search}
            onSearchChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            searchPlaceholder="Search by name, by email"
            searchLabel="Search users"
            extras={
            <div className="flex items-end gap-3">
                  <div className="min-w-[8rem] max-w-xs">
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">
                      Role
                    </label>
                    <select
                  value={roleFilter}
                  onChange={(e) => {
                    setRoleFilter(e.target.value as "ALL" | "ADMIN" | "USER");
                    setPage(1);
                  }}
                  className={dashboardSelectClassName}>
                  
                      <option value="ALL">ALL ROLES</option>
                      <option value="USER">USER</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </div>
                  <div className="min-w-[11rem] max-w-xs">
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">
                      Sort
                    </label>
                    <select
                  value={`${sortKey}:${dir}`}
                  onChange={(e) => {
                    const [key, direction] = e.target.value.split(":") as [UserSortKey, SortDirection];
                    setSortKey(key);
                    setDir(direction);
                    setPage(1);
                  }}
                  className={dashboardSelectClassName}>
                  
                      <option value="name:asc">Name A-Z</option>
                      <option value="name:desc">Name Z-A</option>
                      <option value="email:asc">Email A-Z</option>
                      <option value="role:asc">Role A-Z</option>
                      <option value="active:desc">Active first</option>
                    </select>
                  </div>
                </div>
            }
            actions={
            <DashboardIconButton
              icon={faPlus}
              label="New user"
              variant="primary"
              onClick={() => {
                resetCreateForm();
                setCreateOpen(true);
              }} />

            } />

          }>
          
          {isLoading ?
          <div className="flex flex-col items-center justify-center gap-3 py-16 font-headline text-xs uppercase tracking-widest text-neutral-400">
              <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-primary" />
              Processing request…
            </div> :

          <DataTable>
              <thead className="bg-black/20">
                <TableHeadRow>
                  <TableHeaderCell>User</TableHeaderCell>
                  <TableHeaderCell>Email</TableHeaderCell>
                  <TableHeaderCell>Role</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell />
                </TableHeadRow>
              </thead>
              <tbody>
                {pagedUsers.map((item) =>
              <tr key={item._id} className="border-t border-outline-variant/20">
                    <TableCell>
                      {item.firstName} {item.lastName}
                    </TableCell>
                    <TableCell>{item.email}</TableCell>
                    <TableCell>{item.role}</TableCell>
                    <TableCell>{item.isActive === false ? "Inactive" : "Active"}</TableCell>
                    <TableCell>
                      <RowEditDelete
                    onPreview={() =>
                    setPreview({
                      title: "User",
                      record: toPreviewRecord(item)
                    })
                    }
                    onEdit={() => setEditTarget(item)}
                    onDelete={() => void deleteUserRow(item)} />
                  
                    </TableCell>
                  </tr>
              )}
                {sortedFilteredUsers.length === 0 ?
              <tr>
                    <TableCell colSpan={5} className="py-10 text-center text-xs uppercase tracking-widest text-neutral-500">
                      {users.length === 0 ?
                  "No users returned from the API yet." :
                  "No users match your search."}
                    </TableCell>
                  </tr> :
              null}
              </tbody>
            </DataTable>
          }
        </AdminTableSection>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-[10px] uppercase tracking-widest text-neutral-500">
            <span>{sortedFilteredUsers.length} total</span>
            <span>•</span>
            <span>5 per page</span>
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </div>

        {error ?
        <div className="border border-error/30 bg-error/5 text-error text-xs uppercase tracking-widest p-4">{error}</div> :
        null}

        <div className="text-[10px] tracking-widest uppercase text-neutral-600">
          If GET /users is unavailable, this module may show a limited or empty list until the API is reachable.
        </div>

        <DashboardPreviewHost preview={preview} onClose={() => setPreview(null)} />

        <Modal
          open={createOpen}
          onClose={closeCreateModal}
          title="Create user"
          description="Register a new platform account with email and password.">
          
          <form onSubmit={handleCreateUser} className="space-y-4">
            <Input
              id="create-user-first"
              label="First name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
              autoComplete="given-name" />
            
            <Input
              id="create-user-last"
              label="Last name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
              autoComplete="family-name" />
            
            <Input
              id="create-user-email"
              label="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              type="email"
              autoComplete="email" />
            
            <Input
              id="create-user-password"
              label="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              type="password"
              minLength={8}
              autoComplete="new-password" />
            
            <div>
              <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as "ADMIN" | "USER")}
                className={dashboardSelectClassName}>
                
                <option value="USER">USER</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="ghost" className="rounded-none" onClick={closeCreateModal}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmittingCreate}
                className="rounded-none bg-gradient-to-r from-primary-container to-on-primary-fixed-variant text-on-primary disabled:opacity-60">
                
                {isSubmittingCreate ? "Creating…" : "Create"}
              </Button>
            </div>
          </form>
        </Modal>

        <Modal
          open={Boolean(editTarget)}
          onClose={() => {
            setEditTarget(null);
            setEditPassword("");
          }}
          title="Edit User"
          description="Update account profile fields, role, status, and optionally password.">
          
          {editTarget ?
          <form onSubmit={handleEditSubmit} className="space-y-4">
              <Input
              id="edit-user-first"
              label="First name"
              value={editTarget.firstName ?? ""}
              onChange={(e) => setEditTarget((prev) => prev ? { ...prev, firstName: e.target.value } : prev)} />
            
              <Input
              id="edit-user-last"
              label="Last name"
              value={editTarget.lastName ?? ""}
              onChange={(e) => setEditTarget((prev) => prev ? { ...prev, lastName: e.target.value } : prev)} />
            
              <Input
              id="edit-user-email"
              label="Email"
              type="email"
              value={editTarget.email}
              onChange={(e) => setEditTarget((prev) => prev ? { ...prev, email: e.target.value } : prev)}
              required />
            
              <div>
                <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">Role</label>
                <select
                value={editTarget.role}
                onChange={(e) =>
                setEditTarget((prev) => prev ? { ...prev, role: e.target.value as "ADMIN" | "USER" } : prev)
                }
                className={dashboardSelectClassName}>
                
                  <option value="USER">USER</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>
              <Input
              id="edit-user-password"
              label="New password (optional)"
              type="password"
              value={editPassword}
              onChange={(e) => setEditPassword(e.target.value)}
              minLength={8}
              autoComplete="new-password" />
            
              <label className="flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-neutral-400">
                <input
                type="checkbox"
                checked={editTarget.isActive !== false}
                onChange={(e) =>
                setEditTarget((prev) => prev ? { ...prev, isActive: e.target.checked } : prev)
                }
                className="h-4 w-4 rounded-none border-outline-variant bg-transparent" />
              
                Active account
              </label>
              <div className="flex justify-end gap-3 pt-2">
                <Button
                type="button"
                variant="ghost"
                className="rounded-none"
                onClick={() => {
                  setEditTarget(null);
                  setEditPassword("");
                }}>
                
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmittingEdit} className="rounded-none bg-gradient-to-r from-primary-container to-on-primary-fixed-variant text-on-primary disabled:opacity-60">
                  {isSubmittingEdit ? "Saving..." : "Save"}
                </Button>
              </div>
            </form> :
          null}
        </Modal>
      </div>
    </RoleGuard>);

}
