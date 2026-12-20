import {
  Archive,
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  CircleQuestionMark,
  Copy,
  Download,
  Ellipsis,
  ExternalLink,
  Eye,
  File,
  Flag,
  GraduationCap,
  Hand,
  Info,
  LayoutGrid,
  Lightbulb,
  MessageSquare,
  Minus,
  Moon,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  SearchX,
  SkipForward,
  SlidersHorizontal,
  Sun,
  Table,
  Trash,
  TriangleAlert,
  Upload,
  X,
} from 'lucide-react';
import type { LucideIcon, LucideProps } from 'lucide-react';

export interface IIconProps extends Omit<LucideProps, 'ref' | 'size'> {
  /** Width and height in pixels. Defaults to 18. */
  size?: number;
}

const makeIcon = (name: string, Glyph: LucideIcon) => {
  function Icon({ size = 18, ...props }: IIconProps) {
    return <Glyph size={size} aria-hidden="true" focusable="false" {...props} />;
  }

  Icon.displayName = name;
  return Icon;
};

export const ArchiveIcon = makeIcon('ArchiveIcon', Archive);
export const ArrowLeftIcon = makeIcon('ArrowLeftIcon', ArrowLeft);
export const ArrowRightIcon = makeIcon('ArrowRightIcon', ArrowRight);
export const BookOpenIcon = makeIcon('BookOpenIcon', BookOpen);
export const CheckIcon = makeIcon('CheckIcon', Check);
export const ChevronDownIcon = makeIcon('ChevronDownIcon', ChevronDown);
export const ChevronLeftIcon = makeIcon('ChevronLeftIcon', ChevronLeft);
export const CloseIcon = makeIcon('CloseIcon', X);
export const CopyIcon = makeIcon('CopyIcon', Copy);
export const DownloadIcon = makeIcon('DownloadIcon', Download);
export const ExternalLinkIcon = makeIcon('ExternalLinkIcon', ExternalLink);
export const EyeIcon = makeIcon('EyeIcon', Eye);
export const FileIcon = makeIcon('FileIcon', File);
export const FlagIcon = makeIcon('FlagIcon', Flag);
export const GraduationCapIcon = makeIcon('GraduationCapIcon', GraduationCap);
export const GridIcon = makeIcon('GridIcon', LayoutGrid);
export const HandIcon = makeIcon('HandIcon', Hand);
export const HelpIcon = makeIcon('HelpIcon', CircleQuestionMark);
export const InfoIcon = makeIcon('InfoIcon', Info);
export const LightbulbIcon = makeIcon('LightbulbIcon', Lightbulb);
export const MessageIcon = makeIcon('MessageIcon', MessageSquare);
export const MinusIcon = makeIcon('MinusIcon', Minus);
export const MoonIcon = makeIcon('MoonIcon', Moon);
export const MoreIcon = makeIcon('MoreIcon', Ellipsis);
export const PencilIcon = makeIcon('PencilIcon', Pencil);
export const PlayIcon = makeIcon('PlayIcon', Play);
export const PlusIcon = makeIcon('PlusIcon', Plus);
export const RetryIcon = makeIcon('RetryIcon', RotateCcw);
export const SearchIcon = makeIcon('SearchIcon', Search);
export const SearchOffIcon = makeIcon('SearchOffIcon', SearchX);
export const SkipForwardIcon = makeIcon('SkipForwardIcon', SkipForward);
export const SlidersIcon = makeIcon('SlidersIcon', SlidersHorizontal);
export const SortIcon = makeIcon('SortIcon', ArrowDownUp);
export const SunIcon = makeIcon('SunIcon', Sun);
export const TableIcon = makeIcon('TableIcon', Table);
export const TrashIcon = makeIcon('TrashIcon', Trash);
export const UploadIcon = makeIcon('UploadIcon', Upload);
export const WarningIcon = makeIcon('WarningIcon', TriangleAlert);
