// Типы для public/embed.js (протокол 1). Контракт — docs/EMBED.md.
declare namespace Qalyp {
  type Severity = "err" | "warn";

  interface Options {
    /** Адрес сервера Qalyp. По умолчанию — откуда загружен embed.js. */
    base?: string;
    /** Адрес кафедры: окно откроется как её страница /k/<org>. Нужен, если передаёте code. */
    org?: string;
    /** Профиль правил из /library/index.json, например "gost-diploma". */
    profile?: string;
    /** Код доступа организации: QLS-… для студентов, QLO-… для сотрудников. */
    code?: string;
    /** Своя кнопка выбора файла внутри окна (по умолчанию есть). */
    picker?: boolean;
    /** Панель выбора профиля внутри окна (по умолчанию есть). */
    profilePanel?: boolean;
    /** Блок сверки источников (по умолчанию есть). */
    sources?: boolean;
    /** Показать список правил, которые проверяет только человек (по умолчанию скрыт, в нём сотни строк). */
    manual?: boolean;
    /** Режим проверяющего: кнопки «принять / отклонить замечание». */
    reviewer?: boolean;
    /** Сохранять исправленный файл на диск пользователя (по умолчанию да). Событие "file" приходит в любом случае. */
    download?: boolean;
    /** Фиксированная высота окна; без неё окно само подстраивает высоту. */
    height?: number | string;
    minHeight?: number;
    title?: string;
    timeout?: number;
  }

  interface Finding { sev: Severity; group: string; title: string; detail: string; fix: string; where: { place: string; text: string }[]; }
  interface LawItem { sev: Severity; status: string; text: string; act: string; article: string; reason: string; url: string; }

  interface Result {
    v: 1;
    at: string;
    sample: boolean;
    file: { name: string; size: number; sha256: string; words: number };
    profile: { id: string; name: string; source: string; approvedByOrg: boolean; undecided: string[] };
    format: { score: number; errors: number; warnings: number; items: Finding[] };
    law: { status: "idle" | "run" | "done" | "stale" | "error"; found: number; red?: number; yellow?: number; ok?: number; date?: string; items?: LawItem[] };
    sources: { status: "idle" | "run" | "done" | "error"; total: number; confirmed?: number; similar?: number; notFound?: number; notCheckable?: number; error?: number };
    /** Сколько правил документа программа не измеряет: их смотрит человек. */
    manual: number;
  }

  interface Widget {
    readonly iframe: HTMLIFrameElement;
    readonly ready: Promise<{ v: 1; profiles: { id: string; name: string; title: string; year: string }[]; profile?: { name: string; undecided: string[] } }>;
    check(file: File | Blob | ArrayBuffer, options?: { name?: string; profile?: string; law?: boolean }): Promise<Result>;
    profile(id: string): Promise<{ name: string; undecided: string[] }>;
    code(code: string): Promise<{ accepted: boolean }>;
    result(): Promise<Result | null>;
    fix(): Promise<{ done: number }>;
    clear(): Promise<boolean>;
    on(event: "ready", fn: (info: unknown) => void): () => void;
    on(event: "result", fn: (r: Result) => void): () => void;
    on(event: "file", fn: (f: { name: string; file: ArrayBuffer }) => void): () => void;
    on(event: "height", fn: (px: number) => void): () => void;
    on(event: "clear" | "error", fn: (x: unknown) => void): () => void;
    destroy(): void;
  }

  const version: 1;
  function mount(target: string | HTMLElement, options?: Options): Widget;
}
export = Qalyp;
export as namespace Qalyp;
