import React, { useEffect, useRef, useState } from "react";
import {
  FolderSearch,
  Globe,
  Files,
  Shield,
  CloudSnow,
  Train,
  Utensils,
  Mail,
  Carrot,
  Bus,
  Hotel,
  Notebook,
  Pen,
  Scale,
  MessagesSquare,
  Target,
  Users,
  Drama,
  Braces,
  Lightbulb,
  Ruler,
  Network,
  HelpCircle,
  ListOrdered,
  Split,
  FlaskConical,
  LayoutTemplate,
  FileText,
  Stamp,
  Clipboard,
  Table,
  Calculator,
  Filter,
  Combine,
  ChartColumn,
  Presentation,
  Send,
  Footprints,
  Move,
  Sun,
  Eclipse,
  Layers,
  Palette,
  Mountain,
  UserRound,
  Crop,
  Image,
  ShoppingBag,
  Smile,
  Shapes,
  GalleryHorizontal,
  Printer,
  Shirt,
  Timer,
  Scroll,
  PanelsTopLeft,
  Video,
  Play,
  PersonStanding,
  Trees,
  Mic,
  Scissors,
  Plane,
  Smartphone,
  Film,
  Subtitles,
  Clapperboard,
  Radio,
  Speech,
  AudioLines,
  Wind,
  Music,
  SlidersHorizontal,
  Backpack,
  Tags,
  Megaphone,
  Calendar,
  Headphones,
  GitCompare,
  ChartLine,
  Repeat,
  BookOpen,
  LayoutDashboard,
  Monitor,
  FormInput,
  Percent,
  Database,
  Bug,
  Rocket,
  Workflow,
  Lock,
  GitBranch,
  Copy,
  Undo,
  Eye,
  ClipboardCheck,
  Brush,
  Briefcase,
  Code,
  Bot,
  Compass,
  Scan,
  Focus,
  WandSparkles,
  Pencil,
  ZoomIn,
  Settings,
  CheckCheck,
  Award,
  Flag,
} from "lucide-react";
const motifs = [
  [FolderSearch, Globe, Files, Shield, CloudSnow],
  [
    Train,
    Utensils,
    Mail,
    Carrot,
    Bus,
    Hotel,
    Notebook,
    Pen,
    Scale,
    MessagesSquare,
  ],
  [
    Target,
    Users,
    Drama,
    Braces,
    Lightbulb,
    Ruler,
    Network,
    HelpCircle,
    ListOrdered,
    Split,
    FlaskConical,
    LayoutTemplate,
  ],
  [
    FileText,
    Stamp,
    Clipboard,
    Table,
    Calculator,
    Filter,
    Combine,
    ChartColumn,
    Presentation,
    Send,
  ],
  [
    Footprints,
    Move,
    Sun,
    Eclipse,
    Layers,
    Palette,
    Mountain,
    UserRound,
    Crop,
    Image,
    ShoppingBag,
    Smile,
    Shapes,
    GalleryHorizontal,
    Printer,
  ],
  [
    Shirt,
    Timer,
    Scroll,
    PanelsTopLeft,
    Video,
    Play,
    PersonStanding,
    Trees,
    Mic,
    Scissors,
    Plane,
    Smartphone,
    Film,
    Subtitles,
    Clapperboard,
  ],
  [Radio, Speech, AudioLines, Wind, Music, SlidersHorizontal],
  [
    Backpack,
    Tags,
    Megaphone,
    Calendar,
    Headphones,
    GitCompare,
    ChartLine,
    Repeat,
  ],
  [
    BookOpen,
    LayoutDashboard,
    Monitor,
    FormInput,
    Percent,
    Database,
    Bug,
    Rocket,
  ],
  [Workflow, Lock, GitBranch, Copy, Undo, Eye, ClipboardCheck],
  [Brush, Briefcase, Code, Bot],
];
const badges = [
  Compass,
  Scan,
  Focus,
  WandSparkles,
  Pencil,
  ZoomIn,
  Settings,
  CheckCheck,
  Flag,
  Award,
];
export function Cover({ a, b, c }) {
  const image = {
    backgroundPosition:
      ((a % 4) * 100) / 3 + "% " + Math.floor(a / 4) * 50 + "%",
  };
  if (b == null)
    return <span aria-hidden="true" className="atlas" style={image} />;
  const Icon = motifs[a][b],
    Badge = badges[c],
    h = (+a * 53 + b * 23 + (c ?? -1) * 17 + 212) % 360;
  return (
    <span
      aria-hidden="true"
      className="coverArt"
      style={{
        "--tone": h + "deg",
        "--angle": ((b * 7 + (+c || 0) * 3) % 21) - 10 + "deg",
      }}
    >
      <span className="atlas" style={image} />
      <span className="medal">
        <Icon strokeWidth={1.65} />
        {Badge && (
          <i>
            <Badge />
          </i>
        )}
      </span>
    </span>
  );
}
export function Mentor() {
  const ref = useRef(),
    [live, L] = useState(false),
    [hint, H] = useState(0);
  useEffect(() => {
    let dispose,
      active = true;
    if (window.WebGL2RenderingContext)
      import("./mentor")
        .then((m) => {
          if (active) {
            dispose = m.mount(ref.current);
            L(!!dispose);
          }
        })
        .catch(() => L(false));
    return () => {
      active = false;
      dispose?.();
    };
  }, []);
  return (
    <section className="mentorBox">
      <div>
        <b>RAINY　✦　AI ACADEMY</b>
        <h1>Та юу хийж сурмаар байна вэ?</h1>
        <p aria-live="polite">
          {
            [
              "Сайн уу? Би Rainy багш байна. Доорх дөрвөн хичээлээс нэгийг сонгоод үнэгүй туршаарай.",
              "Анх удаа ашиглаж байгаа бол ChatGPT-ээс эхлээрэй. Хоёр өдрийн аялал хамт төлөвлөе.",
              "Зураг сонирхдог уу? Барааны зурагт гэрэл, дэвсгэрээ хэрхэн сонгохыг туршаарай.",
              "Промпт гэдэг нь AI-д өгөх заавар юм. Зөгийн балны шошго бичиж дадлага хийцгээе.",
            ][hint]
          }
        </p>
      </div>
      <button
        className="mentorBtn"
        aria-label="Rainy багшийн дараагийн зөвлөгөө"
        onClick={() => H((x) => (x + 1) % 4)}
      >
        {!live && <img src="/rainy.webp" alt="" />}
        <canvas ref={ref} style={{ opacity: +live }} />
        <span>✦ Зөвлөгөө авах</span>
      </button>
    </section>
  );
}
