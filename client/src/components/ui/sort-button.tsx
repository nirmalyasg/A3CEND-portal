import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react";
import { Button } from "./button";

/**
 * A button to sort items by date.
 *
 * @param {string} sortOrder The current sort order.
 * @param {React.Dispatch<React.SetStateAction<string>>} [setSortOrder]
 *  React.Dispatch<React.SetStateAction<string>> - An optional SetStateAction to update the sort order state.
 * @param {() => void} [toggleOrder]
 *   An optional function to call when the button is clicked. You have to add your own logic to update the sort order.
 *
 * @example
 * import { SortButton } from "@/components/ui/sort-button"
 *  //if you pass setSortOrder no need to pass toggleOrder
 * <SortButton sortOrder="asc" setSortOrder={setSortOrder}/>
 */
export const SortButton = ({
  sortOrder,
  setSortOrder,
  toggleOrder,
  label='Date'
}: {

  sortOrder: string;
  setSortOrder?: React.Dispatch<React.SetStateAction<string>>;
  toggleOrder?: () => void;
  label?:string
}) => {
  const toggleSortOrder = () => {
    setSortOrder &&
      setSortOrder((prevOrder) =>
        prevOrder === "default"
          ? "asc"
          : prevOrder === "asc"
          ? "desc"
          : "default"
      );
  };

  let Icon;
  if (sortOrder === "asc") Icon = ArrowUp;
  else if (sortOrder === "desc") Icon = ArrowDown;
  else Icon = ArrowUpDown;

  return (
    <Button
      onClick={toggleOrder ? toggleOrder : toggleSortOrder}
      variant="outline"
      className="flex items-center text-sm text-white-700 gap-2 px-3 hover:opacity-100 opacity-70"
    >
      <span >{label}</span>
      <Icon className="w-4 h-4" />
    </Button>
  );
};
