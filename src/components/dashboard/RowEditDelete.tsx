"use client";

import { faEye, faPen, faTrash } from "@fortawesome/free-solid-svg-icons";
import { DashboardIconButton } from "./DashboardIconButton";

type Props = {

  onPreview?: () => void;
  onEdit: () => void;
  onDelete: () => void;

  deleteActionLabel?: string;
};

export function RowEditDelete({ onPreview, onEdit, onDelete, deleteActionLabel = "Delete" }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      {onPreview ?
      <DashboardIconButton icon={faEye} label="Preview" variant="rowPreview" onClick={onPreview} /> :
      null}
      <DashboardIconButton icon={faPen} label="Edit" variant="rowEdit" onClick={onEdit} />
      <DashboardIconButton icon={faTrash} label={deleteActionLabel} variant="rowDelete" onClick={onDelete} />
    </div>);

}
