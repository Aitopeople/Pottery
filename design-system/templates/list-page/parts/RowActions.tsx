import { EllipsisIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export interface RowAction {
  label: string;
  onSelect?: () => void;
  /** Destructive: shown last, after a separator, in the danger style. */
  danger?: boolean;
}

export interface RowActionsProps {
  /** The trigger's name, with the row in it: "Actions for ORD-1207-0001". Every row's button is told apart. */
  label: string;
  actions: RowAction[];
}

/**
 * What can be done to one row, behind one button at the row's end. Two to five actions; with one, put a
 * Button in the cell instead; a destructive one goes last, apart from the rest.
 */
export function RowActions({ label, actions }: RowActionsProps) {
  const safe = actions.filter((a) => !a.danger);
  const danger = actions.filter((a) => a.danger);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button iconOnly variant="ghost" size="sm" aria-label={label} />}>
        <EllipsisIcon aria-hidden size={16} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {safe.map((a) => (
          <DropdownMenuItem key={a.label} onClick={a.onSelect}>
            {a.label}
          </DropdownMenuItem>
        ))}
        {safe.length > 0 && danger.length > 0 && <DropdownMenuSeparator />}
        {danger.map((a) => (
          <DropdownMenuItem key={a.label} variant="danger" onClick={a.onSelect}>
            {a.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
