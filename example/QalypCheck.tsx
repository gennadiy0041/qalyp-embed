// Проверка работы Qalyp: готовый компонент для React 18 и Ant Design 5. Других зависимостей нет.
//
// Вариант 1. Отдельная страница (пункт меню «Проверка работы»):
//   <Route path="qalyp" element={<QalypPage />} />
//
// Вариант 2. Кнопка рядом с вашей загрузкой файла (например, в задании):
//   <QalypButton file={file} profile="gost-diploma" onResult={(r) => setCheck(r)} onFixed={(f) => setFile(f)} />
//   Файл передаётся окну Qalyp прямо в браузере. На сервер Qalyp он не уходит.
//
// Настройка — в одном месте, здесь:
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Button, Card, Modal, Result as AntResult, Space, Spin, Statistic, Tag, Upload, message } from "antd";

const QALYP_BASE = "https://qalyp.up.railway.app"; // позже — адрес на вашем сервере
const QALYP_PROFILES = [
  // id берите из https://qalyp.up.railway.app/library/index.json
  { id: "gost-diploma", name: "Дипломная работа (ГОСТ 7.32)" },
  { id: "gost-course", name: "Курсовая работа (ГОСТ 7.32)" },
];

// ---- типы (полные — в embed.d.ts) ----
export interface QalypResult {
  v: 1;
  at: string;
  file: { name: string; size: number; sha256: string; words: number };
  profile: { id: string; name: string; approvedByOrg: boolean; undecided: string[] };
  format: { score: number; errors: number; warnings: number; items: { sev: "err" | "warn"; group: string; title: string; detail: string; fix: string }[] };
  law: { status: string; found: number; red?: number; yellow?: number };
  sources: { status: string; total: number; confirmed?: number; similar?: number; notFound?: number };
  manual: number;
}
interface Widget {
  ready: Promise<unknown>;
  check(file: Blob | ArrayBuffer, o?: { name?: string; profile?: string }): Promise<QalypResult>;
  fix(): Promise<{ done: number }>;
  on(event: string, fn: (x: any) => void): () => void;
  destroy(): void;
}
declare global { interface Window { Qalyp?: { mount(el: HTMLElement, o: object): Widget } } }

// ---- загрузка embed.js один раз ----
let loading: Promise<void> | null = null;
function loadQalyp(): Promise<void> {
  if (window.Qalyp) return Promise.resolve();
  if (!loading) {
    loading = new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = `${QALYP_BASE}/embed.js`;
      s.onload = () => ok();
      s.onerror = () => { loading = null; no(new Error("Сервер проверки недоступен. Работу можно сдать и без проверки.")); };
      document.head.appendChild(s);
    });
  }
  return loading;
}

// ---- окно ----
interface FrameProps { file?: File | null; profile?: string; org?: string; code?: string; height?: number; onResult?: (r: QalypResult) => void; onFixed?: (f: File) => void; onError?: (m: string) => void }

export function QalypFrame({ file, profile, org, code, height, onResult, onFixed, onError }: FrameProps) {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<Widget | null>(null);
  const [busy, setBusy] = useState(true);
  const cb = useRef({ onResult, onFixed, onError });
  cb.current = { onResult, onFixed, onError };

  useEffect(() => {
    let dead = false;
    loadQalyp()
      .then(() => {
        if (dead || !box.current || !window.Qalyp) return;
        // picker: false — файл выбирают на вашей странице, а не внутри окна
        const w = window.Qalyp.mount(box.current, { base: QALYP_BASE, profile, org, code, height, picker: file === undefined, profilePanel: !profile, download: !cb.current.onFixed });
        widget.current = w;
        w.on("result", (r: QalypResult) => cb.current.onResult?.(r));
        w.on("file", (f: { name: string; file: ArrayBuffer }) =>
          cb.current.onFixed?.(new File([f.file], f.name, { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" })));
        return w.ready.then(() => { if (!dead) setBusy(false); });
      })
      .catch((e: Error) => { if (!dead) { setBusy(false); cb.current.onError?.(e.message); } });
    return () => { dead = true; widget.current?.destroy(); widget.current = null; };
  }, [profile, org, code, height]);   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (busy || !file || !widget.current) return;
    widget.current.check(file, { name: file.name }).catch((e: Error) => cb.current.onError?.(e.message));
  }, [file, busy]);

  return <Spin spinning={busy} tip="Открываю проверку…"><div ref={box} style={{ minHeight: 360 }} /></Spin>;
}

// ---- страница «Проверка работы» ----
export function QalypPage() {
  const [profile, setProfile] = useState(QALYP_PROFILES[0].id);
  const [file, setFile] = useState<File | null>(null);
  const [res, setRes] = useState<QalypResult | null>(null);
  const [err, setErr] = useState("");

  const pick = useCallback((f: File) => {
    if (!/\.docx$/i.test(f.name)) { message.error("Нужен файл .docx"); return Upload.LIST_IGNORE; }
    setErr(""); setRes(null); setFile(f);
    return false;                       // на ваш сервер файл тоже не отправляем
  }, []);

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      <Card title="Проверка работы перед сдачей" extra={<Tag color="blue">решает человек</Tag>}>
        <Space wrap style={{ marginBottom: 12 }}>
          {QALYP_PROFILES.map((p) => <Button key={p.id} type={p.id === profile ? "primary" : "default"} onClick={() => setProfile(p.id)}>{p.name}</Button>)}
        </Space>
        <Upload.Dragger accept=".docx" maxCount={1} beforeUpload={pick} onRemove={() => { setFile(null); setRes(null); }}>
          <p className="ant-upload-text">Перетащите .docx или нажмите, чтобы выбрать</p>
          <p className="ant-upload-hint">Файл проверяется в браузере и никуда не загружается. Проверка добровольная и не заменяет «Антиплагиат.ВУЗ».</p>
        </Upload.Dragger>
        {err && <Alert style={{ marginTop: 12 }} type="error" showIcon message={err} />}
        {res && (
          <Space size={32} wrap style={{ marginTop: 16 }}>
            <Statistic title="Ошибок оформления" value={res.format.errors} />
            <Statistic title="Предупреждений" value={res.format.warnings} />
            <Statistic title="Норм права найдено" value={res.law.found} />
            <Statistic title="Источников" value={res.sources.total} />
          </Space>
        )}
        {res && res.profile.undecided.length > 0 && <Alert style={{ marginTop: 12 }} type="info" showIcon message={`Не проверялось, в документе два значения: ${res.profile.undecided.join(", ")}`} />}
      </Card>
      {file && <Card styles={{ body: { padding: 0 } }}><QalypFrame key={profile} file={file} profile={profile} onResult={setRes} onError={setErr} /></Card>}
    </Space>
  );
}

// ---- кнопка для существующей формы загрузки ----
interface ButtonProps { file: File | null; profile?: string; org?: string; code?: string; onResult?: (r: QalypResult) => void; onFixed?: (f: File) => void }

export function QalypButton({ file, profile = QALYP_PROFILES[0].id, org, code, onResult, onFixed }: ButtonProps) {
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState("");
  return (
    <>
      <Button disabled={!file} onClick={() => { setErr(""); setOpen(true); }}>Проверить оформление</Button>
      <Modal open={open} onCancel={() => setOpen(false)} footer={null} width="min(1200px, 96vw)" title="Проверка работы" destroyOnClose>
        {err ? <AntResult status="warning" title={err} /> : <QalypFrame file={file} profile={profile} org={org} code={code} height={640} onResult={onResult} onFixed={onFixed} onError={setErr} />}
      </Modal>
    </>
  );
}
