"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { AdminModuleShell } from "@/components/dashboard/AdminModuleShell";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBox, faPlus, faSpinner, faUpload } from "@fortawesome/free-solid-svg-icons";
import { productsService } from "@/features/products/products.service";
import { categoriesService } from "@/features/categories/categories.service";
import { Product } from "@/features/products/products.types";
import { Category } from "@/features/categories/categories.types";
import { DataTable, TableCell, TableHeadRow, TableHeaderCell } from "@/components/ui/table";
import { getApiErrorMessage } from "@/services/api";
import { productFormSchema, ProductFormValues } from "@/schemas/product.schema";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { DashboardIconButton } from "@/components/dashboard/DashboardIconButton";
import { confirmAction, notifyError, notifySuccess } from "@/utils/alerts";
import { RowEditDelete } from "@/components/dashboard/RowEditDelete";
import {
  DashboardPreviewHost,
  toPreviewRecord,
  type DashboardPreviewState } from
"@/components/dashboard/RecordPreviewModal";
import { dashboardSelectClassName, dashboardTextareaClassName } from "@/lib/dashboard-field-classes";
import { cn } from "@/lib/utils";
import { matchesAdminSearch } from "@/lib/admin-table-search";
import { invalidateDashboardNavCountsCache } from "@/lib/dashboard-nav-counts";
import { AdminTableSection, AdminTableToolbar } from "@/components/dashboard/AdminTableToolbar";
import { sortRows, compareText, compareNum, compareBool, type SortDirection } from "@/lib/sort-utils";
import { publicMediaSrc } from "@/lib/media-url";
import { uploadFileToStorage } from "@/features/storage/storage.service";

const productDefaults: ProductFormValues = {
  name: "",
  description: "",
  imageUrl: "",
  priceCents: "",
  currency: "EUR",
  categoryId: "",
  stock: "",
  isPublished: true
};
const PAGE_SIZE = 5;

type ProductSortKey = "name" | "category" | "price" | "stock" | "published";

function formatMoney(cents: number, currency = "EUR") {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(cents / 100);
}

function categoryLabel(categoryId: string | undefined, map: Map<string, string>): string {
  if (!categoryId) return "—";
  return map.get(categoryId) ?? categoryId;
}

export default function ProductsPage() {
  const productImageFileRef = useRef<HTMLInputElement>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageDropActive, setImageDropActive] = useState(false);

  const [rows, setRows] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [preview, setPreview] = useState<DashboardPreviewState>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<ProductSortKey>("name");
  const [dir, setDir] = useState<SortDirection>("asc");

  const categoryById = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) {
      map.set(c._id, c.name);
    }
    return map;
  }, [categories]);

  const filtered = useMemo(() => {
    return rows.filter((p) =>
    matchesAdminSearch(
      search,
      p.name,
      p.description,
      categoryLabel(p.categoryId, categoryById),
      p._id
    )
    );
  }, [rows, search, categoryById]);

  const sortedFiltered = useMemo(() => {
    const label = (p: Product) => categoryLabel(p.categoryId, categoryById);
    return sortRows(filtered, sortKey, dir, {
      name: (a, b) => compareText(a.name, b.name),
      category: (a, b) => compareText(label(a), label(b)),
      price: (a, b) => compareNum(a.priceCents, b.priceCents),
      stock: (a, b) => compareNum(a.stock ?? 0, b.stock ?? 0),
      published: (a, b) => compareBool(a.isPublished !== false, b.isPublished !== false)
    });
  }, [filtered, sortKey, dir, categoryById]);

  const totalPages = Math.max(1, Math.ceil(sortedFiltered.length / PAGE_SIZE));
  const paged = useMemo(
    () => sortedFiltered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [sortedFiltered, page]
  );

  useEffect(() => {
    setPage((prev) => Math.min(prev, totalPages));
  }, [totalPages]);

  useEffect(() => {
    setPage(1);
  }, [sortKey, dir]);

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: productDefaults
  });

  const imageUrlWatch = form.watch("imageUrl");

  const applyProductImageFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      void notifyError("Invalid file", "Drop an image file (PNG, JPG, WebP, …).");
      return;
    }
    setImageUploading(true);
    try {
      const { url } = await uploadFileToStorage(file, "products");
      form.setValue("imageUrl", url, { shouldValidate: true, shouldDirty: true });
      await notifySuccess("Image uploaded — URL is set.");
    } catch (err) {
      await notifyError("Upload failed", getApiErrorMessage(err, "Request failed"));
    } finally {
      setImageUploading(false);
    }
  };

  const onProductImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await applyProductImageFile(file);
  };

  const onProductImageDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImageDropActive(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await applyProductImageFile(file);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, cats] = await Promise.all([
      productsService.list(),
      categoriesService.list().catch(() => [] as Category[])]
      );
      setRows(data);
      setCategories(cats);
    } catch (e) {
      setError(getApiErrorMessage(e, "Failed to load products"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const closeModal = () => {
    setOpen(false);
    setEditing(null);
    form.reset(productDefaults);
  };

  const openCreate = () => {
    setEditing(null);
    form.reset(productDefaults);
    setOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    form.reset({
      name: p.name,
      description: p.description ?? "",
      imageUrl: p.imageUrl ?? "",
      priceCents: String(p.priceCents),
      currency: p.currency ?? "EUR",
      categoryId: p.categoryId ?? "",
      stock: p.stock != null ? String(p.stock) : "",
      isPublished: p.isPublished !== false
    });
    setOpen(true);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const payload = {
        name: values.name,
        description: values.description,
        imageUrl: values.imageUrl?.trim() || undefined,
        priceCents: Number(values.priceCents),
        currency: values.currency || "EUR",
        categoryId: values.categoryId || undefined,
        stock: values.stock && values.stock.trim() !== "" ? Number(values.stock) : undefined,
        isPublished: values.isPublished
      };
      if (editing) {
        await productsService.update(editing._id, payload);
        await notifySuccess("Product updated");
        invalidateDashboardNavCountsCache();
      } else {
        await productsService.create(payload);
        await notifySuccess("Product created");
        invalidateDashboardNavCountsCache();
      }
      closeModal();
      void load();
    } catch (e) {
      await notifyError(editing ? "Update failed" : "Create failed", getApiErrorMessage(e, "Request failed"));
    }
  });

  const remove = async (id: string) => {
    const ok = await confirmAction({
      title: "Delete product?",
      text: "This product will be removed from the catalog.",
      confirmButtonText: "Delete"
    });
    if (!ok) return;
    try {
      await productsService.remove(id);
      await notifySuccess("Product deleted");
      invalidateDashboardNavCountsCache();
      void load();
    } catch (e) {
      await notifyError("Delete failed", getApiErrorMessage(e, "Request failed"));
    }
  };

  return (
    <RoleGuard route="/dashboard/products">
      <AdminModuleShell
        icon={faBox}
        title="Products"
        subtitle="Shop inventory aligned with categories and stock levels."
        dashboardRoute="/dashboard/products"
        statLabel="Total products">
        
        {loading ?
        <div className="flex items-center gap-3 text-neutral-400 text-xs uppercase tracking-widest py-12">
            <FontAwesomeIcon icon={faSpinner} className="w-4 h-4 animate-spin text-primary" />
            Loading…
          </div> :
        null}
        {error ?
        <div className="border border-error/30 bg-error/5 text-error text-xs uppercase tracking-widest p-4">{error}</div> :
        null}

        {!loading && !error ?
        <>
            <AdminTableSection
            toolbar={
            <AdminTableToolbar
              searchValue={search}
              onSearchChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              searchPlaceholder="Search by name, description, category…"
              searchLabel="Search products"
              extras={
              <div className="min-w-[11rem] max-w-xs">
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">
                      Sort
                    </label>
                    <select
                  value={`${sortKey}:${dir}`}
                  onChange={(e) => {
                    const [key, direction] = e.target.value.split(":") as [ProductSortKey, SortDirection];
                    setSortKey(key);
                    setDir(direction);
                    setPage(1);
                  }}
                  className={dashboardSelectClassName}>
                  
                      <option value="name:asc">Name A-Z</option>
                      <option value="name:desc">Name Z-A</option>
                      <option value="price:asc">Price low-high</option>
                      <option value="price:desc">Price high-low</option>
                      <option value="stock:desc">Stock high-low</option>
                      <option value="published:desc">Published first</option>
                    </select>
                  </div>
              }
              actions={
              <DashboardIconButton icon={faPlus} label="New product" variant="primary" onClick={openCreate} />
              } />

            }>
            
            <div className="overflow-x-auto">
            <DataTable className="min-w-[640px]">
              <thead className="bg-black/20">
                <TableHeadRow>
                  <TableHeaderCell className="w-14"> </TableHeaderCell>
                  <TableHeaderCell>Name</TableHeaderCell>
                  <TableHeaderCell>Category</TableHeaderCell>
                  <TableHeaderCell>Price</TableHeaderCell>
                  <TableHeaderCell>Stock</TableHeaderCell>
                  <TableHeaderCell>Published</TableHeaderCell>
                  <TableHeaderCell />
                </TableHeadRow>
              </thead>
              <tbody>
                {paged.map((p) => {
                    const thumbSrc = p.imageUrl ? publicMediaSrc(p.imageUrl) ?? p.imageUrl : undefined;
                    return (
                      <tr key={p._id} className="border-t border-outline-variant/20">
                    <TableCell className="w-14 align-middle">
                      {thumbSrc ?

                          <img
                            src={thumbSrc}
                            alt=""
                            className="h-10 w-10 border border-outline-variant/30 bg-black/20 object-cover" /> :


                          <span
                            className="inline-block h-10 w-10 border border-outline-variant/30 bg-black/20"
                            aria-hidden />

                          }
                    </TableCell>
                    <TableCell className="min-w-0 max-w-[240px] font-headline uppercase text-sm">
                      <span className="block truncate" title={p.name}>
                        {p.name}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-sm text-neutral-300" title={p.categoryId ?? undefined}>
                      {categoryLabel(p.categoryId, categoryById)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">{formatMoney(p.priceCents, p.currency ?? "EUR")}</TableCell>
                    <TableCell className="tabular-nums">{p.stock ?? "—"}</TableCell>
                    <TableCell>{p.isPublished === false ? "No" : "Yes"}</TableCell>
                    <TableCell>
                      <RowEditDelete
                            onPreview={() =>
                            setPreview({
                              title: `Product · ${p.name}`,
                              record: toPreviewRecord(p),
                              publicHref: `/shop/${p._id}`
                            })
                            }
                            onEdit={() => openEdit(p)}
                            onDelete={() => void remove(p._id)} />
                          
                    </TableCell>
                  </tr>);

                  })}
                {sortedFiltered.length === 0 ?
                  <tr>
                    <TableCell colSpan={7} className="py-10 text-center text-xs uppercase tracking-widest text-neutral-500">
                      {rows.length === 0 ?
                      "No products returned from the API yet." :
                      "No products match your search."}
                    </TableCell>
                  </tr> :
                  null}
              </tbody>
            </DataTable>
            </div>
          </AdminTableSection>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-500 tabular-nums">
              {sortedFiltered.length === 0 ?
              "0 of 0" :
              `${(page - 1) * PAGE_SIZE + 1} – ${Math.min(page * PAGE_SIZE, sortedFiltered.length)} of ${sortedFiltered.length}`}
            </p>
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
          </> :
        null}

        <DashboardPreviewHost preview={preview} onClose={() => setPreview(null)} />

        <Modal
          open={open}
          onClose={closeModal}
          title={editing ? "Edit product" : "Create product"}
          description="Set name, optional image (upload to storage or paste URL), pricing, category, and stock. Maps to the TitanOS product entity.">
          
          <form
            onSubmit={onSubmit}
            className="flex max-h-[min(68vh,440px)] flex-col overflow-hidden sm:max-h-[min(72vh,480px)]">
            
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain pr-1 [scrollbar-gutter:stable]">
            <Input id="product-name" label="Name" {...form.register("name")} />
            <div>
              <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">
                Product image
              </label>
              <p className="text-[10px] text-neutral-500 mb-2 leading-relaxed">
                Upload a catalog image to the <span className="text-neutral-400">products</span> folder, or paste a URL.
              </p>
              <input
                  ref={productImageFileRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  tabIndex={-1}
                  aria-label="Choose product image file"
                  onChange={onProductImageFile} />
                
              <div
                  role="button"
                  tabIndex={0}
                  aria-disabled={imageUploading}
                  onClick={() => {
                    if (!imageUploading) productImageFileRef.current?.click();
                  }}
                  onKeyDown={(e) => {
                    if (imageUploading) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      productImageFileRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setImageDropActive(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setImageDropActive(false);
                  }}
                  onDrop={onProductImageDrop}
                  className={cn(
                    "w-full cursor-pointer border border-dashed px-3 py-4 text-center transition-colors rounded-none",
                    "bg-black/10 hover:bg-black/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    imageDropActive ? "border-primary bg-primary/10" : "border-outline-variant/60",
                    imageUploading && "pointer-events-none cursor-not-allowed opacity-60"
                  )}>
                  
                {imageUploading ?
                  <span className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-neutral-300">
                    <FontAwesomeIcon icon={faSpinner} className="w-4 h-4 animate-spin text-primary" />
                    Uploading…
                  </span> :

                  <span className="flex flex-col items-center gap-1.5 text-[11px] uppercase tracking-widest text-neutral-400">
                    <FontAwesomeIcon icon={faUpload} className="w-5 h-5 text-primary/80" />
                    <span>Drop image here or click to browse</span>
                    <span className="text-[10px] font-normal normal-case tracking-normal text-neutral-500">
                      PNG, JPG, WebP, GIF…
                    </span>
                  </span>
                  }
              </div>
              {imageUrlWatch?.trim() ?
                <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-start">
                  <div className="shrink-0 overflow-hidden border border-outline-variant/40 bg-black/30">
                    <img
                      src={publicMediaSrc(imageUrlWatch) ?? imageUrlWatch}
                      alt=""
                      className="h-16 w-28 object-cover sm:h-20 sm:w-36" />
                    
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-[10px] uppercase tracking-widest text-neutral-500">Preview</p>
                    <p className="line-clamp-2 break-all font-mono text-[10px] text-neutral-400" title={imageUrlWatch}>
                      {imageUrlWatch}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      className="rounded-none px-0 text-[10px] uppercase tracking-widest text-error hover:text-error"
                      onClick={() => {
                        form.setValue("imageUrl", "", { shouldValidate: true, shouldDirty: true });
                      }}>
                      
                      Clear image
                    </Button>
                  </div>
                </div> :
                null}
              <div className="mt-3">
                <Input
                    id="product-image-url"
                    label="Or paste image URL"
                    placeholder="https://…"
                    {...form.register("imageUrl")} />
                  
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">Description</label>
              <textarea
                  {...form.register("description")}
                  rows={3}
                  className={cn(dashboardTextareaClassName, "min-h-0 resize-none")} />
                
            </div>
            <Input id="product-price" label="Price (cents)" type="number" {...form.register("priceCents")} />
            <Input id="product-currency" label="Currency (ISO)" {...form.register("currency")} placeholder="EUR" />
            <div>
              <label className="block text-[10px] font-bold tracking-[0.2em] text-neutral-500 uppercase mb-2">Category</label>
              <select {...form.register("categoryId")} className={dashboardSelectClassName}>
                <option value="">— None —</option>
                {categories.map((c) =>
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                  )}
              </select>
            </div>
            <Input id="product-stock" label="Stock" type="number" {...form.register("stock")} />
            <label className="flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-neutral-400">
              <input type="checkbox" {...form.register("isPublished")} className="h-4 w-4 rounded-none border-outline-variant bg-transparent" />
              Published
            </label>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-outline-variant/30 bg-surface-container-low/98 pt-4 mt-4 -mx-6 px-6">
              <Button type="button" variant="ghost" className="rounded-none" onClick={closeModal}>
                Cancel
              </Button>
              <Button type="submit" className="rounded-none bg-gradient-to-r from-primary-container to-on-primary-fixed-variant text-on-primary">
                {editing ? "Save" : "Create"}
              </Button>
            </div>
          </form>
        </Modal>
      </AdminModuleShell>
    </RoleGuard>);

}
