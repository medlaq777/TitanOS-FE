/**
 * @jest-environment jsdom
 */
import { renderHook, act } from "@testing-library/react";
import { usePublicFeedList } from "@/hooks/usePublicFeedList";
import { createMockAuthContextValue } from "@/test";
import { PUBLIC_FEED_GUEST_LIMIT, PUBLIC_FEED_MEMBER_PAGE_SIZE } from "@/lib/public-feed-limits";

const mockUseAuth = jest.fn();
jest.mock("../../contexts/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));

const mockUsePathname = jest.fn(() => "/articles");
jest.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
}));

describe("usePublicFeedList", () => {
  beforeEach(() => {
    mockUsePathname.mockReturnValue("/articles");
    mockUseAuth.mockReturnValue(createMockAuthContextValue({ loading: false, authenticated: false }));
  });

  it("limits guests to PUBLIC_FEED_GUEST_LIMIT items", () => {
    const items = Array.from({ length: 12 }, (_, i) => i);
    const { result } = renderHook(() => usePublicFeedList(items));
    expect(result.current.displayItems).toHaveLength(PUBLIC_FEED_GUEST_LIMIT);
    expect(result.current.asMember).toBe(false);
  });

  it("shows login gate when guest and list exceeds guest limit", () => {
    const items = Array.from({ length: PUBLIC_FEED_GUEST_LIMIT + 1 }, (_, i) => i);
    const { result } = renderHook(() => usePublicFeedList(items));
    expect(result.current.showLoginGate).toBe(true);
    expect(result.current.loginHref).toContain("/auth/login?from=");
    expect(result.current.loginHref).toContain(encodeURIComponent("/articles"));
  });

  it("pages members with PUBLIC_FEED_MEMBER_PAGE_SIZE", () => {
    mockUseAuth.mockReturnValue(createMockAuthContextValue({ authenticated: true }));
    const n = PUBLIC_FEED_MEMBER_PAGE_SIZE * 3 + 1;
    const items = Array.from({ length: n }, (_, i) => i);
    const { result } = renderHook(() => usePublicFeedList(items));

    expect(result.current.asMember).toBe(true);
    expect(result.current.totalPages).toBe(4);
    expect(result.current.displayItems).toHaveLength(PUBLIC_FEED_MEMBER_PAGE_SIZE);
    expect(result.current.showPagination).toBe(true);

    act(() => {
      result.current.setPage(2);
    });
    expect(result.current.displayItems[0]).toBe(PUBLIC_FEED_MEMBER_PAGE_SIZE);
  });

  it("does not paginate for members when list fits one page", () => {
    mockUseAuth.mockReturnValue(createMockAuthContextValue({ authenticated: true }));
    const items = Array.from({ length: PUBLIC_FEED_MEMBER_PAGE_SIZE }, (_, i) => i);
    const { result } = renderHook(() => usePublicFeedList(items));
    expect(result.current.totalPages).toBe(1);
    expect(result.current.showPagination).toBe(false);
  });

  it("exposes limit constants", () => {
    const { result } = renderHook(() => usePublicFeedList([]));
    expect(result.current.guestLimit).toBe(PUBLIC_FEED_GUEST_LIMIT);
    expect(result.current.memberPageSize).toBe(PUBLIC_FEED_MEMBER_PAGE_SIZE);
  });
});
