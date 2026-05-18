// shadcn-style primitives
export { Button, buttonVariants } from './button';
export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent } from './card';
export { Input } from './input';
export { Badge, badgeVariants } from './badge';
export { Avatar, AvatarImage, AvatarFallback } from './avatar';
export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuGroup,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuRadioGroup,
} from './dropdown-menu';
export { Separator } from './separator';

// Airbnb-style primitives — Phase 2 (foundational)
export { TextInput } from './text-input';
export type { TextInputProps } from './text-input';
export { IconButton, iconButtonVariants } from './icon-button';
export type { IconButtonProps } from './icon-button';
export { NewTag } from './new-tag';
export type { NewTagProps } from './new-tag';

// Airbnb-style primitives — Phase 4a (composite)
export { SearchBarPill } from './search-bar-pill';
export type { SearchBarPillProps, SearchBarSegment } from './search-bar-pill';
export { PropertyCard } from './property-card';
export type { PropertyCardProps, PropertyCardBadge, PropertyCardImage } from './property-card';
export { ExperienceCard } from './experience-card';
export type { ExperienceCardProps } from './experience-card';
export { BalanceDisplay } from './balance-display';
export type { BalanceDisplayProps } from './balance-display';
export { ReservationCard } from './reservation-card';
export type { ReservationCardProps } from './reservation-card';
export { HostCard } from './host-card';
export type { HostCardProps } from './host-card';
export { AmenityRow, AmenityList } from './amenity-row';
export type { AmenityRowProps, AmenityListProps } from './amenity-row';
export { ReviewsCard } from './reviews-card';
export type { ReviewsCardProps, ReviewItem } from './reviews-card';
