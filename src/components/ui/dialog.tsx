import React from 'react';
import { DialogPrimitive } from './DialogPrimitive';


export const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  props["aria-describedby"] = "dialog-description",
  <DialogPrimitive.Content ref={ref} className={className} {...props}>
    {children}
  </DialogPrimitive.Content>
));


export const DialogFooter = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Footer>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Footer>
>(({ className, children, ...props }, ref) => (
  <DialogPrimitive.Footer ref={ref} className={className} {...props}>
    {children}
  </DialogPrimitive.Footer>
));


export const DialogHeader = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Header>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Header>
>(({ className, children, ...props }, ref) => (
  <DialogPrimitive.Header ref={ref} className={className} {...props}>
    {children}
  </DialogPrimitive.Header>
));


export const DialogPrimitive = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive>
>(({ className, children, ...props }, ref) => (
  <div className={className} ref={ref} role="dialog" {...props}>
    {children}
  </div>
));


export const DialogTrigger = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Trigger>
>(({ className, children, ...props }, ref) => (
  <DialogPrimitive.Trigger ref={ref} className={className} {...props}>
    {children}
  </DialogPrimitive.Trigger>
));