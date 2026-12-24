import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { twMerge } from "tailwind-merge";
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 h-10 font-medium disabled:pointer-events-none [&_svg]:size-[17px]",
  {
    variants: {
      variant: {
        default: "bg-[#00776c] text-white hover:bg-[#005f57]",
        outline: "border border-[#00776c] text-[#00776c] hover:bg-teal-50",
        ghost: "text-slate-600 hover:bg-slate-100",
      },
      size: { default: "", sm: "px-3 h-8 text-sm", icon: "size-9 p-0" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);
export function Button({
  asChild,
  variant,
  size,
  className,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={twMerge(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
