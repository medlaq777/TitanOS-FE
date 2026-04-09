import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
  className?: string;
}

export function Pagination({ page, totalPages, onPageChange, className }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = getPageNumbers(page, totalPages);

  return (
    <div className={cn("flex items-center justify-between gap-4 py-4", className)}>
      <Button
        type="button"
        variant="outline"
        className="rounded-none text-xs uppercase tracking-widest"
        disabled={page <= 1}
        onClick={() => onPageChange(Math.max(1, page - 1))}>
        
        Previous
      </Button>

      <div className="flex items-center gap-2">
        {pages.map((value, index) => {
          if (value === "dots") {
            return (
              <span key={`dots-${index}`} className="px-2 text-xs text-neutral-500">
                ...
              </span>);

          }

          const isCurrent = value === page;
          return (
            <Button
              key={value}
              type="button"
              variant={isCurrent ? "default" : "outline"}
              className={cn(
                "h-8 min-w-8 rounded-none px-3 text-xs uppercase tracking-widest",
                isCurrent ? "bg-primary text-on-primary" : ""
              )}
              onClick={() => onPageChange(value)}>
              
              {value}
            </Button>);

        })}
      </div>

      <Button
        type="button"
        variant="outline"
        className="rounded-none text-xs uppercase tracking-widest"
        disabled={page >= totalPages}
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}>
        
        Next
      </Button>
    </div>);

}

function getPageNumbers(page: number, totalPages: number): Array<number | "dots"> {
  const pages: Array<number | "dots"> = [];

  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i += 1) {
      pages.push(i);
    }
    return pages;
  }

  pages.push(1);

  if (page > 3) {
    pages.push("dots");
  }

  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);

  for (let i = start; i <= end; i += 1) {
    pages.push(i);
  }

  if (page < totalPages - 2) {
    pages.push("dots");
  }

  pages.push(totalPages);

  return pages;
}
