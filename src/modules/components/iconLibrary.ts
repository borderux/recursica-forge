/**
 * Icon Library Abstraction
 * 
 * This file provides an abstraction layer for icon libraries, allowing
 * easy switching between different icon libraries without changing code.
 * 
 * Currently using: Phosphor Icons and Radix UI Icons
 * To switch libraries, update the imports and iconMap below.
 */

import React from 'react'

// Import only the icons we actually use - this allows Vite to tree-shake unused icons
import {
  AlignBottomSimpleIcon,
  AlignTopIcon,
  AlignTopSimpleIcon,
  AngleIcon,
  ArrowArcLeftIcon,
  ArrowBendRightDownIcon,
  ArrowClockwiseIcon,
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowLineDownIcon,
  ArrowLineLeftIcon,
  ArrowLineRightIcon,
  ArrowLineUpIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ArrowsClockwiseIcon,
  ArrowsHorizontalIcon,
  ArrowsInIcon,
  ArrowsInLineHorizontalIcon,
  ArrowsInLineVerticalIcon,
  ArrowsOutIcon,
  ArrowsOutCardinalIcon,
  ArrowsOutLineHorizontalIcon,
  ArrowsOutLineVerticalIcon,
  ArrowsOutSimpleIcon,
  ArrowsVerticalIcon,
  ArticleIcon,
  AsteriskIcon,
  BellIcon,
  BoundingBoxIcon,
  BugBeetleIcon,
  CalendarBlankIcon,
  CaretDoubleLeftIcon,
  CaretDoubleRightIcon,
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CaretUpIcon,
  ChatIcon,
  CheckIcon,
  CheckCircleIcon,
  CheckSquareIcon,
  CircleIcon,
  CircleDashedIcon,
  CircleHalfIcon,
  CircleHalfTiltIcon,
  CircleNotchIcon,
  ClockIcon,
  ColumnsIcon,
  CopySimpleIcon,
  CornersInIcon,
  CornersOutIcon,
  CrownIcon,
  CursorIcon,
  CursorClickIcon,
  CursorTextIcon,
  DiamondIcon,
  DiamondsFourIcon,
  DotsThreeIcon,
  DownloadIcon,
  EnvelopeIcon,
  EqualsIcon,
  ExcludeIcon,
  EyeIcon,
  EyeSlashIcon,
  FadersHorizontalIcon,
  FileIcon,
  FileDashedIcon,
  FileSvgIcon,
  FileTextIcon,
  FireIcon,
  FlaskIcon,
  FrameCornersIcon,
  FunnelSimpleIcon,
  GitDiffIcon,
  GlobeIcon,
  GlobeSimpleIcon,
  GlobeSimpleXIcon,
  GoogleLogoIcon,
  GridFourIcon,
  HammerIcon,
  HandPointingIcon,
  HeartIcon,
  HouseIcon,
  ImageSquareIcon,
  InfoIcon,
  LayoutIcon,
  LightningIcon,
  LineSegmentIcon,
  LineVerticalIcon,
  LinkIcon,
  ListIcon,
  MagnifyingGlassIcon,
  MinusIcon,
  MinusSquareIcon,
  MoonIcon,
  PaintBrushIcon,
  PaintBrushBroadIcon,
  PaintBucketIcon,
  PaletteIcon,
  PaperPlaneTiltIcon,
  PauseIcon,
  PencilIcon,
  PencilLineIcon,
  PlusIcon,
  ProhibitIcon,
  QueueIcon,
  RadioButtonIcon,
  RectangleIcon,
  ResizeIcon,
  RowsIcon,
  RulerIcon,
  ScalesIcon,
  ShieldIcon,
  ShuffleIcon,
  SignOutIcon,
  SlidersHorizontalIcon,
  SparkleIcon,
  SplitHorizontalIcon,
  SplitVerticalIcon,
  SquareIcon,
  SquareLogoIcon,
  SquaresFourIcon,
  StackIcon,
  StarIcon,
  StopIcon,
  SunIcon,
  SwapIcon,
  SwordIcon,
  TargetIcon,
  TextAUnderlineIcon,
  TextAaIcon,
  TextAlignCenterIcon,
  TextAlignLeftIcon,
  TextAlignRightIcon,
  TextColumnsIcon,
  TextHIcon,
  TextHTwoIcon,
  TextItalicIcon,
  TextStrikethroughIcon,
  TextTIcon,
  TextUnderlineIcon,
  ThumbsUpIcon,
  ToggleRightIcon,
  TrashIcon,
  TreeIcon,
  TreeStructureIcon,
  TrendUpIcon,
  UploadIcon,
  UserIcon,
  UserCircleIcon,
  WarningIcon,
  WrenchIcon,
  XIcon,
} from '@phosphor-icons/react'

// Import Radix UI typography icons
import {
  FontItalicIcon,
  FontRomanIcon,
  UnderlineIcon,
  StrikethroughIcon,
  TextNoneIcon,
  TextIcon,
  FontBoldIcon,
  FontSizeIcon,
  LetterCaseCapitalizeIcon,
  LetterCaseLowercaseIcon,
  LetterCaseUppercaseIcon,
} from '@radix-ui/react-icons'

// Wrapper to normalize Radix icon props (Radix uses width/height, not size)
function createRadixIconWrapper(RadixIcon: typeof UnderlineIcon): IconComponent {
  return ({ size, style, ...props }) => {
    const dimension = typeof size === 'number' || typeof size === 'string' ? size : undefined
    const width = dimension || props.width || 16
    const height = dimension || props.height || 16
    return React.createElement(RadixIcon, {
      width,
      height,
      style,
      ...props
    })
  }
}

// Simple slash icon component (Phosphor doesn't have a slash icon)
const SlashIcon: IconComponent = ({ style, ...props }) => {
  return React.createElement('span', { style: { display: 'inline-block', ...style }, ...props }, '/')
}

// Text T with slash icon (custom combination)
const TextTSlashIcon: IconComponent = ({ style, size, ...props }) => {
  const iconSize = typeof size === 'number' ? size : 16
  return React.createElement('div', {
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      width: iconSize,
      height: iconSize,
      ...style
    },
    ...props
  }, [
    React.createElement(TextTIcon, { key: 'text-t', size: iconSize, style: { opacity: 0.5 } }),
    React.createElement('span', {
      key: 'slash',
      style: {
        position: 'absolute',
        fontSize: `${iconSize * 0.8}px`,
        fontWeight: 'bold',
        transform: 'rotate(-15deg)',
        color: 'currentColor',
      }
    }, '/')
  ])
}

// Type for icon component props
export type IconComponent = React.ComponentType<{
  className?: string
  style?: React.CSSProperties
  width?: number | string
  height?: number | string
  [key: string]: unknown
}>

// Map of icon names (kebab-case) to Phosphor icon components
const phosphorIconMap: Record<string, IconComponent> = {
  // Navigation & Arrows
  'arrow-up': ArrowUpIcon,
  'arrow-down': ArrowDownIcon,
  'arrow-left': ArrowLeftIcon,
  'arrow-right': ArrowRightIcon,
  'arrow-long-up': ArrowUpIcon,
  'arrow-long-down': ArrowDownIcon,
  'arrow-long-left': ArrowLeftIcon,
  'arrow-long-right': ArrowRightIcon,
  'arrow-line-up': ArrowLineUpIcon,
  'arrow-line-down': ArrowLineDownIcon,
  'arrow-line-left': ArrowLineLeftIcon,
  'arrow-line-right': ArrowLineRightIcon,
  'arrow-bend-right-down': ArrowBendRightDownIcon,
  'arrow-clockwise': ArrowClockwiseIcon,
  'arrows-clockwise': ArrowsClockwiseIcon,
  'arrow-path': ArrowClockwiseIcon,
  'arrow-uturn-left': ArrowArcLeftIcon,
  'undo': ArrowArcLeftIcon,
  'chevron-up': CaretUpIcon,
  'chevron-down': CaretDownIcon,
  'chevron-left': CaretLeftIcon,
  'chevron-right': CaretRightIcon,
  'caret-up': CaretUpIcon,
  'caret-down': CaretDownIcon,
  'caret-left': CaretLeftIcon,
  'caret-right': CaretRightIcon,
  'chevron-double-left': CaretDoubleLeftIcon,
  'chevron-double-right': CaretDoubleRightIcon,
  'arrows-up-down': ArrowsVerticalIcon,
  'arrows-vertical': ArrowsVerticalIcon,
  'arrows-right-left': ArrowsHorizontalIcon,
  'arrows-left-right': ArrowsHorizontalIcon,
  'arrows-horizontal': ArrowsHorizontalIcon,
  'arrows-in': ArrowsInIcon,
  'arrows-out': ArrowsOutIcon,
  'arrows-pointing-in': ArrowsInIcon,
  'arrows-pointing-out': ArrowsOutIcon,
  'arrows-out-simple': ArrowsOutSimpleIcon,
  'arrows-out-cardinal': ArrowsOutCardinalIcon,

  // Link & Actions
  'link': LinkIcon,
  'external-link': LinkIcon,
  'arrow-top-right-on-square': LinkIcon,
  'sign-out': SignOutIcon,
  'share': SignOutIcon,
  'upload': UploadIcon,
  'arrow-up-tray': UploadIcon,
  'download': DownloadIcon,
  'arrow-down-tray': DownloadIcon,
  'trash': TrashIcon,
  'pencil': PencilIcon,
  'edit': PencilIcon,
  'pencil-square': PencilIcon,
  'magnifying-glass': MagnifyingGlassIcon,
  'search': MagnifyingGlassIcon,
  'plus': PlusIcon,
  'minus': MinusIcon,
  'x': XIcon,
  'x-mark': XIcon,
  'check': CheckIcon,
  'check-circle': CheckCircleIcon,
  'check-square': CheckSquareIcon,
  'info': InfoIcon,
  'warning': WarningIcon,
  'article': ArticleIcon,
  'file-text': FileTextIcon,
  'document-text': FileTextIcon,
  'file-svg': FileSvgIcon,
  'copy-simple': CopySimpleIcon,
  'cursor-click': CursorClickIcon,

  // Communication & Social
  'bell': BellIcon,
  'envelope': EnvelopeIcon,
  'chat': ChatIcon,
  'paper-plane': PaperPlaneTiltIcon,
  'heart': HeartIcon,
  'thumbs-up': ThumbsUpIcon,
  'star': StarIcon,
  'user': UserIcon,
  'google-logo': GoogleLogoIcon,

  // UI Components & States
  'house': HouseIcon,
  'home': HouseIcon,
  'calendar': CalendarBlankIcon,
  'calendar-blank': CalendarBlankIcon,
  'calendar-days': CalendarBlankIcon,
  'sun': SunIcon,
  'moon': MoonIcon,
  'eye': EyeIcon,
  'eye-slash': EyeSlashIcon,
  'bug': BugBeetleIcon,
  'asterisk-color': AsteriskIcon,
  'options': DotsThreeIcon,
  'ellipsis-horizontal': DotsThreeIcon,
  'resize': ResizeIcon,
  'variant-size': ResizeIcon,
  'variant-color': DiamondsFourIcon,
  'diamonds-four': DiamondsFourIcon,
  'palette': PaletteIcon,
  'swatch': PaletteIcon,
  'globe': GlobeIcon,
  'globe-simple': GlobeSimpleIcon,
  'globe-simple-x': GlobeSimpleXIcon,
  'paint-brush': PaintBrushIcon,
  'paint-brush-broad': PaintBrushBroadIcon,
  'paint-bucket': PaintBucketIcon,
  'stack': StackIcon,
  'layers': StackIcon,
  'circle-stack': StackIcon,
  'square-2-stack': StackIcon,
  'square-3-stack-3d': StackIcon,
  'rectangle-stack': StackIcon,
  'shadow': StackIcon,
  'grid-four': GridFourIcon,
  'squares-four': SquaresFourIcon,
  'squares-2x2': GridFourIcon,
  'rectangle-group': GridFourIcon,
  'plus-square': PlusIcon,
  'squares-plus': PlusIcon,
  'list': ListIcon,
  'list-bullet': ListIcon,
  'bars-3': ListIcon,
  'queue-list': QueueIcon,
  'queue': QueueIcon,
  'columns': ColumnsIcon,
  'view-columns': ColumnsIcon,
  'rows': RowsIcon,
  'layout': LayoutIcon,
  'scale': ScalesIcon,
  'equals': EqualsIcon,
  'pause': PauseIcon,
  'swap': SwapIcon,
  'split-horizontal': SplitHorizontalIcon,
  'diamond': DiamondIcon,
  'circle': CircleIcon,
  'circle-half': CircleHalfIcon,
  'circle-half-tilt': CircleHalfTiltIcon,
  'square': SquareIcon,
  'square-logo': SquareLogoIcon,
  'frame-corners': FrameCornersIcon,
  'target': TargetIcon,
  'hand-pointing': HandPointingIcon,
  'radio-button': RadioButtonIcon,
  'corners-out': CornersOutIcon,
  'border': FrameCornersIcon,
  'angle': AngleIcon,
  'slash': SlashIcon,

  // Typography
  'text-aa': TextAaIcon,
  'text-underline': TextUnderlineIcon,
  'text-strikethrough': TextStrikethroughIcon,
  'text-t': TextTIcon,
  'text-a-underline': TextAUnderlineIcon,
  'text-t-slash': TextTSlashIcon,
  'text-italic': TextItalicIcon,
  'align-left': TextAlignLeftIcon,
  'align-center': TextAlignCenterIcon,
  'align-right': TextAlignRightIcon,
  'text-align-left': TextAlignLeftIcon,
  'text-align-center': TextAlignCenterIcon,
  'text-align-right': TextAlignRightIcon,
  'bars-arrow-up': TextAaIcon,

  // Radix UI typography icons
  'radix-font-italic': createRadixIconWrapper(FontItalicIcon),
  'radix-font-roman': createRadixIconWrapper(FontRomanIcon),
  'radix-underline': createRadixIconWrapper(UnderlineIcon),
  'radix-strikethrough': createRadixIconWrapper(StrikethroughIcon),
  'radix-text-none': createRadixIconWrapper(TextNoneIcon),
  'radix-text': createRadixIconWrapper(TextIcon),
  'radix-font-bold': createRadixIconWrapper(FontBoldIcon),
  'radix-font-size': createRadixIconWrapper(FontSizeIcon),
  'radix-letter-case-uppercase': createRadixIconWrapper(LetterCaseUppercaseIcon),
  'radix-letter-case-lowercase': createRadixIconWrapper(LetterCaseLowercaseIcon),
  'radix-letter-case-capitalize': createRadixIconWrapper(LetterCaseCapitalizeIcon),

  // Layout Properties
  'arrows-in-line-horizontal': ArrowsInLineHorizontalIcon,
  'arrows-out-line-horizontal': ArrowsOutLineHorizontalIcon,
  'arrows-in-line-vertical': ArrowsInLineVerticalIcon,
  'arrows-out-line-vertical': ArrowsOutLineVerticalIcon,
  'sliders-horizontal': SlidersHorizontalIcon,
  'faders-horizontal': FadersHorizontalIcon,
  'funnel-simple': FunnelSimpleIcon,
  'filter': FunnelSimpleIcon,
  'split-vertical': SplitVerticalIcon,
  'line-segment': LineSegmentIcon,
  'stop': StopIcon,
  'minus-square': MinusSquareIcon,
  'circle-dashed': CircleDashedIcon,
  'text-columns': TextColumnsIcon,

  // Time
  'clock': ClockIcon,
  'circle-notch': CircleNotchIcon,
  'corners': CornersInIcon,
  'pencil-line': PencilLineIcon,
  'border-outer': FrameCornersIcon,
  'user-circle': UserCircleIcon,
  'text-h': TextHIcon,

  // Nature & Objects
  'fire': FireIcon,
  'flask': FlaskIcon,
  'exclude': ExcludeIcon,
  'git-diff': GitDiffIcon,
  'shuffle': ShuffleIcon,
  'tree': TreeIcon,
  'trend-up': TrendUpIcon,
  'shield': ShieldIcon,
  'crown': CrownIcon,
  'lightning': LightningIcon,
  'sparkle': SparkleIcon,
  'sword': SwordIcon,
  'hammer': HammerIcon,
  'wrench': WrenchIcon,
  'image-square': ImageSquareIcon,
  'prohibit': ProhibitIcon,
  'text-h-two': TextHTwoIcon,
  'text-input': TextTIcon,
  'cursor': CursorIcon,
  'dots-three': DotsThreeIcon,
  'opacity': SparkleIcon,
  'asterisk': AsteriskIcon,
  'toggle-right': ToggleRightIcon,
  'ruler': RulerIcon,
  'rectangle': RectangleIcon,
  'tree-structure': TreeStructureIcon,
  'align-top': AlignTopIcon,
  'align-top-simple': AlignTopSimpleIcon,
  'align-bottom-simple': AlignBottomSimpleIcon,
  'line-vertical': LineVerticalIcon,
  'file': FileIcon,
  'file-dashed': FileDashedIcon,
  'bounding-box': BoundingBoxIcon,
  'cursor-text': CursorTextIcon,
}

/**
 * Get an icon component by name
 * @param iconName - Kebab-case icon name (e.g., "paint-brush")
 * @returns Icon component or null if not found
 */
export function getIcon(iconName: string): IconComponent | null {
  const IconComponent = phosphorIconMap[iconName]
  if (!IconComponent) {
    return null
  }

  return IconComponent
}

/**
 * Get all available icon names
 */
export function getAvailableIconNames(): string[] {
  return Object.keys(phosphorIconMap)
}


