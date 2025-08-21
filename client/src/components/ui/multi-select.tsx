import * as React from "react"
import { X, Plus } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export interface Option {
  value: string
  label: string
}

interface MultiSelectProps {
  options: Option[]
  selected: Option[]
  onChange: (selected: Option[]) => void
  placeholder?: string
  className?: string
  allowCustomValue?: boolean
  onCustomValueAdd?: (value: string) => void
}

export function MultiSelect({
  options,
  selected,
  onChange,
  placeholder = "Select options...",
  className,
  allowCustomValue = false,
  onCustomValueAdd,
}: MultiSelectProps) {
  const [open, setOpen] = React.useState(false)
  const [inputValue, setInputValue] = React.useState("")

  // Filter out options that are already selected
  const availableOptions = options.filter(
    (option) => !(selected || []).some((item) => item.value === option.value)
  )

  const handleUnselect = (option: Option) => {
    onChange((selected || []).filter((item) => item.value !== option.value))
  }
  
  const handleSelect = (option: Option) => {
    // Check if the option is already selected
    if (!(selected || []).some((item) => item.value === option.value)) {
      // Add the option if it's not already selected
      onChange([...(selected || []), option]);
    }
  }
  
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (allowCustomValue && e.key === "Enter" && inputValue.trim() !== "") {
      e.preventDefault()
      onCustomValueAdd?.(inputValue)
      setInputValue("")
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "w-full justify-between hover:bg-background/50",
            (selected || []).length > 0 ? "h-full" : "h-10",
            className
          )}
          onClick={() => setOpen(!open)}
          type="button" // Explicitly set button type to avoid form submission
        >
          <div className="flex flex-wrap gap-1">
            {(selected || []).length > 0 ? (
              (selected || []).map((option) => (
                <Badge
                  key={option.value}
                  variant="secondary"
                  className="mr-1 mb-1"
                >
                  {option.label}
                  <button
                    type="button" // Explicitly set button type to avoid form submission
                    className="ml-1 ring-offset-background rounded-full outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleUnselect(option)
                      }
                    }}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                    }}
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      handleUnselect(option)
                    }}
                  >
                    <X className="h-3 w-3 hover:text-foreground" />
                  </button>
                </Badge>
              ))
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0">
        <Command onKeyDown={handleKeyDown}>
          <CommandInput 
            placeholder="Search..." 
            className="h-9"
            value={inputValue}
            onValueChange={setInputValue}
          />
          <CommandEmpty>
            {allowCustomValue ? (
              <div className="py-3 px-2 text-sm text-muted-foreground">
                No options found. Press Enter to add "{inputValue}" as a custom value.
              </div>
            ) : (
              "No options found."
            )}
          </CommandEmpty>
          <CommandGroup className="max-h-64 overflow-auto">
            {availableOptions.map((option) => (
              <CommandItem
                key={option.value}
                onSelect={() => {
                  handleSelect(option);
                  // Keep the popup open after selection
                  setOpen(true);
                }}
              >
                <div className="flex items-center justify-between w-full">
                  <span>{option.label}</span>
                  <Plus className="h-4 w-4 text-muted-foreground" />
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
