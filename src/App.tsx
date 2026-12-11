import { useEffect, useMemo, useReducer, useState } from "react";

type IconName =
  | "add"
  | "branch"
  | "check"
  | "chevron"
  | "close"
  | "code"
  | "data"
  | "delete"
  | "play"
  | "result"
  | "tune";

const iconPaths: Record<IconName, React.ReactNode> = {
  add: <path d="M12 5v14M5 12h14" />,
  branch: <path d="M6 3v12a4 4 0 0 0 4 4h8M6 7h8a4 4 0 0 0 4-4M3 3h6v4H3zm12 16h6v4h-6zm0-18h6v4h-6z" />,
  check: <path d="m5 12 4 4L19 6" />,
  chevron: <path d="m8 10 4 4 4-4" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  code: <path d="m8 9-4 3 4 3m8-6 4 3-4 3m-2-9-4 12" />,
  data: <path d="M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3Zm0 0v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />,
  delete: <path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6" />,
  play: <path d="m9 6 9 6-9 6V6Z" />,
  result: <path d="M9 5h10v16H5V5h4Zm0 0V3h6v2H9Zm0 6 2 2 4-4m-6 9h6" />,
  tune: <path d="M4 7h10m4 0h2m-6 0a2 2 0 1 0 4 0 2 2 0 0 0-4 0ZM4 17h2m4 0h10M6 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z" />,
};

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {iconPaths[name]}
    </svg>
  );
}

const OPERATORS = [
  { value: "equals", label: "と一致する", symbol: "=" },
  { value: "not_equals", label: "と一致しない", symbol: "≠" },
  { value: "contains", label: "を含む", symbol: "⊃" },
  { value: "starts_with", label: "で始まる", symbol: "^" },
  { value: "ends_with", label: "で終わる", symbol: "$" },
  { value: "greater_than", label: "より大きい", symbol: ">" },
  { value: "less_than", label: "より小さい", symbol: "<" },
  { value: "is_empty", label: "が空である", symbol: "∅" },
  { value: "is_not_empty", label: "が空でない", symbol: "∃" },
] as const;

type Operator = (typeof OPERATORS)[number]["value"];
type DataMap = Record<string, string>;
type ConditionNode = {
  id: string;
  type: "condition";
  field: string;
  operator: Operator;
  value: string;
};
type GroupNode = {
  id: string;
  type: "group";
  operator: "AND" | "OR";
  children: LogicNode[];
};
type LogicNode = ConditionNode | GroupNode;
type EvaluatedNode = LogicNode & {
  result: boolean;
  evaluatedValue?: string;
  children?: EvaluatedNode[];
};
type LogicAction =
  | { type: "replace"; tree: GroupNode }
  | { type: "add"; path: number[]; nodeType: "condition" | "group" }
  | { type: "delete"; path: number[] }
  | { type: "update"; path: number[]; field: string; value: string };

const initialTree: GroupNode = {
  id: "root",
  type: "group",
  operator: "AND",
  children: [
    { id: "city", type: "condition", field: "city", operator: "equals", value: "Tokyo" },
    { id: "age", type: "condition", field: "age", operator: "greater_than", value: "20" },
  ],
};

const makeId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

function findNode(root: GroupNode, path: number[]): LogicNode {
  return path.reduce<LogicNode>((node, index) => (node as GroupNode).children[index], root);
}

function logicReducer(state: GroupNode, action: LogicAction): GroupNode {
  if (action.type === "replace") return action.tree;
  const next = structuredClone(state);

  if (action.type === "add") {
    const parent = findNode(next, action.path) as GroupNode;
    parent.children.push(
      action.nodeType === "group"
        ? { id: makeId(), type: "group", operator: "AND", children: [] }
        : { id: makeId(), type: "condition", field: "", operator: "equals", value: "" },
    );
  }

  if (action.type === "delete") {
    const parent = findNode(next, action.path.slice(0, -1)) as GroupNode;
    parent.children.splice(action.path.at(-1) ?? 0, 1);
  }

  if (action.type === "update") {
    const node = findNode(next, action.path) as unknown as Record<string, string>;
    node[action.field] = action.value;
  }

  return next;
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string; icon?: IconName }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex rounded-full bg-[#e8e0eb] p-1" role="group">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition ${
            value === option.value
              ? "bg-white text-[#4f378b] shadow-sm"
              : "text-[#49454f] hover:bg-white/50"
          }`}
          aria-pressed={value === option.value}
        >
          {option.icon && <Icon name={option.icon} size={15} />}
          {option.label}
        </button>
      ))}
    </div>
  );
}

function Panel({
  icon,
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  icon: IconName;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`overflow-hidden rounded-[28px] border border-[#e5dfe6] bg-white shadow-[0_1px_2px_rgba(40,32,42,.06)] ${className}`}>
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#eee8ef] px-5 py-5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#eaddff] text-[#4f378b]">
            <Icon name={icon} size={22} />
          </span>
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.01em] text-[#1d1b20]">{title}</h2>
            <p className="mt-0.5 text-xs text-[#79747e]">{subtitle}</p>
          </div>
        </div>
        {action}
      </header>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

function JsonEditor({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error: string;
}) {
  return (
    <div>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        spellCheck={false}
        aria-label="JSON editor"
        className="min-h-72 w-full resize-y rounded-2xl border border-[#79747e] bg-[#fffbfe] p-4 font-mono text-[13px] leading-6 text-[#1d1b20] outline-none transition focus:border-2 focus:border-[#6750a4] focus:p-[15px]"
      />
      {error && (
        <p className="mt-3 flex items-center gap-2 rounded-xl bg-[#ffdad6] px-4 py-3 text-sm text-[#93000a]">
          <Icon name="close" size={17} />
          {error}
        </p>
      )}
    </div>
  );
}

function DataPanel({ data, onUpdate }: { data: DataMap; onUpdate: (data: DataMap) => void }) {
  const [mode, setMode] = useState<"ui" | "json">("ui");
  const [json, setJson] = useState(JSON.stringify(data, null, 2));
  const [error, setError] = useState("");

  useEffect(() => {
    if (mode === "ui") setJson(JSON.stringify(data, null, 2));
  }, [data, mode]);

  const updateField = (oldKey: string, key: string, value: string) => {
    const next: DataMap = {};
    Object.entries(data).forEach(([currentKey, currentValue]) => {
      next[currentKey === oldKey ? key : currentKey] = currentKey === oldKey ? value : currentValue;
    });
    onUpdate(next);
  };

  const updateJson = (value: string) => {
    setJson(value);
    try {
      const parsed = JSON.parse(value);
      if (!parsed || Array.isArray(parsed) || typeof parsed !== "object") throw new Error();
      onUpdate(Object.fromEntries(Object.entries(parsed).map(([key, val]) => [key, String(val ?? "")])));
      setError("");
    } catch {
      setError("JSONの形式が正しくありません");
    }
  };

  return (
    <Panel
      icon="data"
      title="テストデータ"
      subtitle={`${Object.keys(data).length} フィールド`}
      action={
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "ui", label: "フォーム", icon: "tune" },
            { value: "json", label: "JSON", icon: "code" },
          ]}
        />
      }
    >
      {mode === "json" ? (
        <JsonEditor value={json} onChange={updateJson} error={error} />
      ) : (
        <div className="space-y-3">
          {Object.entries(data).map(([key, value], index) => (
              <div key={index} className="group grid grid-cols-[1fr_1fr_auto] items-center gap-2">
                <label className="relative">
                  <span className="absolute -top-2 left-3 bg-white px-1 text-[11px] text-[#6750a4]">項目名</span>
                  <input
                    value={key}
                    onChange={(event) => updateField(key, event.target.value, value)}
                    className="material-input"
                    aria-label={`${key}の項目名`}
                  />
                </label>
                <label className="relative">
                  <span className="absolute -top-2 left-3 bg-white px-1 text-[11px] text-[#6750a4]">値</span>
                  <input
                    value={value}
                    onChange={(event) => updateField(key, key, event.target.value)}
                    className="material-input"
                    aria-label={`${key}の値`}
                  />
                </label>
                <button
                  className="icon-button text-[#49454f] hover:bg-[#ffdad6] hover:text-[#ba1a1a]"
                  onClick={() => {
                    const next = { ...data };
                    delete next[key];
                    onUpdate(next);
                  }}
                  aria-label={`${key}を削除`}
                >
                  <Icon name="delete" size={19} />
                </button>
              </div>
          ))}
          <button
            className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#79747e] text-sm font-semibold text-[#6750a4] transition hover:bg-[#f7f2fa]"
            onClick={() => {
              let count = 1;
              while (`field_${count}` in data) count++;
              onUpdate({ ...data, [`field_${count}`]: "" });
            }}
          >
            <Icon name="add" size={18} />
            フィールドを追加
          </button>
        </div>
      )}
    </Panel>
  );
}

function Select({
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { children: React.ReactNode }) {
  return (
    <span className="relative min-w-0 flex-1">
      <select {...props} className={`material-select ${props.className ?? ""}`}>
        {children}
      </select>
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#49454f]">
        <Icon name="chevron" size={17} />
      </span>
    </span>
  );
}

function ConditionRow({
  node,
  path,
  fields,
  dispatch,
}: {
  node: ConditionNode;
  path: number[];
  fields: string[];
  dispatch: React.Dispatch<LogicAction>;
}) {
  const update = (field: string, value: string) => dispatch({ type: "update", path, field, value });
  const hasValue = !["is_empty", "is_not_empty"].includes(node.operator);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#ded8e0] bg-white p-3 shadow-sm">
      <Select
        value={node.field}
        onChange={(event) => update("field", event.target.value)}
        aria-label="対象フィールド"
      >
        <option value="" disabled>項目を選択</option>
        {fields.map((field) => <option key={field}>{field}</option>)}
      </Select>
      <Select
        value={node.operator}
        onChange={(event) => update("operator", event.target.value)}
        aria-label="比較演算子"
      >
        {OPERATORS.map((operator) => (
          <option key={operator.value} value={operator.value}>
            {operator.symbol}　{operator.label}
          </option>
        ))}
      </Select>
      {hasValue && (
        <input
          value={node.value}
          onChange={(event) => update("value", event.target.value)}
          placeholder="比較する値"
          className="material-input min-w-28 flex-1"
          aria-label="比較する値"
        />
      )}
      <button
        className="icon-button ml-auto text-[#49454f] hover:bg-[#ffdad6] hover:text-[#ba1a1a]"
        onClick={() => dispatch({ type: "delete", path })}
        aria-label="条件を削除"
      >
        <Icon name="delete" size={19} />
      </button>
    </div>
  );
}

function LogicGroup({
  node,
  path,
  fields,
  dispatch,
  root = false,
}: {
  node: GroupNode;
  path: number[];
  fields: string[];
  dispatch: React.Dispatch<LogicAction>;
  root?: boolean;
}) {
  const isAnd = node.operator === "AND";

  return (
    <div className={`${root ? "" : "ml-2 border-l-2 pl-3 sm:ml-4 sm:pl-5"} ${isAnd ? "border-[#6750a4]" : "border-[#9a4522]"}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className={`rounded-lg px-2 py-1 text-[11px] font-bold tracking-wider ${isAnd ? "bg-[#eaddff] text-[#4f378b]" : "bg-[#ffdbcc] text-[#75331a]"}`}>
            {node.operator}
          </span>
          <Segmented
            value={node.operator}
            onChange={(value) => dispatch({ type: "update", path, field: "operator", value })}
            options={[
              { value: "AND", label: "すべて" },
              { value: "OR", label: "いずれか" },
            ]}
          />
        </div>
        <div className="flex items-center gap-1">
          <button className="small-button" onClick={() => dispatch({ type: "add", path, nodeType: "condition" })}>
            <Icon name="add" size={16} /> 条件
          </button>
          <button className="small-button tonal" onClick={() => dispatch({ type: "add", path, nodeType: "group" })}>
            <Icon name="branch" size={16} /> グループ
          </button>
          {!root && (
            <button className="icon-button hover:bg-[#ffdad6] hover:text-[#ba1a1a]" onClick={() => dispatch({ type: "delete", path })} aria-label="グループを削除">
              <Icon name="delete" size={18} />
            </button>
          )}
        </div>
      </div>
      <div className="space-y-3">
        {node.children.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[#cac4d0] px-4 py-8 text-center text-sm text-[#79747e]">
            条件またはグループを追加してください
          </div>
        )}
        {node.children.map((child, index) =>
          child.type === "group" ? (
            <LogicGroup
              key={child.id}
              node={child}
              path={[...path, index]}
              fields={fields}
              dispatch={dispatch}
            />
          ) : (
            <ConditionRow
              key={child.id}
              node={child}
              path={[...path, index]}
              fields={fields}
              dispatch={dispatch}
            />
          ),
        )}
      </div>
    </div>
  );
}

function LogicPanel({
  tree,
  fields,
  dispatch,
}: {
  tree: GroupNode;
  fields: string[];
  dispatch: React.Dispatch<LogicAction>;
}) {
  const [mode, setMode] = useState<"ui" | "json">("ui");
  const [json, setJson] = useState(JSON.stringify(tree, null, 2));
  const [error, setError] = useState("");

  useEffect(() => {
    if (mode === "ui") setJson(JSON.stringify(tree, null, 2));
  }, [tree, mode]);

  const updateJson = (value: string) => {
    setJson(value);
    try {
      const parsed = JSON.parse(value) as GroupNode;
      if (parsed.type !== "group" || !Array.isArray(parsed.children)) throw new Error();
      dispatch({ type: "replace", tree: parsed });
      setError("");
    } catch {
      setError("ロジックJSONの形式が正しくありません");
    }
  };

  return (
    <Panel
      icon="branch"
      title="ロジック"
      subtitle={`${tree.children.length} 個のルート条件`}
      action={
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "ui", label: "ビルダー", icon: "tune" },
            { value: "json", label: "JSON", icon: "code" },
          ]}
        />
      }
    >
      {mode === "json" ? (
        <JsonEditor value={json} onChange={updateJson} error={error} />
      ) : (
        <LogicGroup
          node={tree}
          path={[]}
          fields={fields}
          dispatch={dispatch}
          root
        />
      )}
    </Panel>
  );
}

function evaluate(node: LogicNode, data: DataMap): EvaluatedNode {
  if (node.type === "group") {
    const children = node.children.map((child) => evaluate(child, data));
    const result = children.length === 0 || (node.operator === "AND"
      ? children.every((child) => child.result)
      : children.some((child) => child.result));
    return { ...node, children, result };
  }

  const actual = data[node.field];
  const actualText = String(actual ?? "").toLowerCase();
  const expectedText = String(node.value ?? "").toLowerCase();
  const actualNumber = Number(actual);
  const expectedNumber = Number(node.value);
  const numeric = actual !== "" && node.value !== "" && !Number.isNaN(actualNumber) && !Number.isNaN(expectedNumber);
  let result = false;

  switch (node.operator) {
    case "equals": result = numeric ? actualNumber === expectedNumber : actualText === expectedText; break;
    case "not_equals": result = numeric ? actualNumber !== expectedNumber : actualText !== expectedText; break;
    case "contains": result = actualText.includes(expectedText); break;
    case "starts_with": result = actualText.startsWith(expectedText); break;
    case "ends_with": result = actualText.endsWith(expectedText); break;
    case "greater_than": result = numeric && actualNumber > expectedNumber; break;
    case "less_than": result = numeric && actualNumber < expectedNumber; break;
    case "is_empty": result = actual == null || actual === ""; break;
    case "is_not_empty": result = actual != null && actual !== ""; break;
  }

  return { ...node, result, evaluatedValue: actual };
}

function ResultNode({ node }: { node: EvaluatedNode }) {
  if (node.type === "group") {
    return (
      <div className="rounded-2xl bg-[#f7f2fa] p-3 sm:p-4">
        <div className="mb-3 flex items-center gap-2">
          <span className={`grid size-6 place-items-center rounded-full ${node.result ? "bg-[#d7f3df] text-[#146c2e]" : "bg-[#ffdad6] text-[#ba1a1a]"}`}>
            <Icon name={node.result ? "check" : "close"} size={15} />
          </span>
          <span className="text-xs font-bold text-[#49454f]">{node.operator === "AND" ? "すべての条件" : "いずれかの条件"}</span>
        </div>
        <div className="space-y-2 border-l border-[#cac4d0] pl-3">
          {node.children?.map((child) => <ResultNode key={child.id} node={child} />)}
        </div>
      </div>
    );
  }

  const operator = OPERATORS.find((item) => item.value === node.operator);
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-white px-3 py-2.5 text-sm">
      <span className={`grid size-6 place-items-center rounded-full ${node.result ? "bg-[#d7f3df] text-[#146c2e]" : "bg-[#ffdad6] text-[#ba1a1a]"}`}>
        <Icon name={node.result ? "check" : "close"} size={15} />
      </span>
      <code className="rounded bg-[#eaddff] px-1.5 py-0.5 text-[#4f378b]">{node.field || "未選択"}</code>
      <span className="text-[#79747e]">{operator?.label}</span>
      {!["is_empty", "is_not_empty"].includes(node.operator) && <code className="font-semibold">{node.value || "—"}</code>}
      <span className="ml-auto text-xs text-[#79747e]">実際値: <code>{String(node.evaluatedValue ?? "undefined")}</code></span>
    </div>
  );
}

function ResultPanel({ result }: { result: EvaluatedNode | null }) {
  const [mode, setMode] = useState<"ui" | "json">("ui");

  return (
    <Panel
      icon="result"
      title="評価結果"
      subtitle={result ? "最新のテスト結果" : "テストを実行してください"}
      action={
        result ? (
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: "ui", label: "概要", icon: "result" },
              { value: "json", label: "JSON", icon: "code" },
            ]}
          />
        ) : undefined
      }
    >
      {!result ? (
        <div className="grid min-h-48 place-items-center rounded-2xl bg-[#f7f2fa] px-6 text-center">
          <div>
            <span className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-[#e8def8] text-[#6750a4]">
              <Icon name="play" size={22} />
            </span>
            <p className="font-medium text-[#49454f]">ロジックを準備できました</p>
            <p className="mt-1 text-sm text-[#79747e]">「テストを実行」を押すと、各条件の結果を確認できます。</p>
          </div>
        </div>
      ) : (
        <>
          <div className={`mb-5 flex items-center gap-4 rounded-2xl p-4 ${result.result ? "bg-[#d7f3df] text-[#0f5223]" : "bg-[#ffdad6] text-[#93000a]"}`}>
            <span className={`grid size-11 shrink-0 place-items-center rounded-full ${result.result ? "bg-[#146c2e]" : "bg-[#ba1a1a]"} text-white`}>
              <Icon name={result.result ? "check" : "close"} size={24} />
            </span>
            <div>
              <p className="text-lg font-bold">{result.result ? "条件をクリアしました" : "条件が一致しません"}</p>
              <p className="text-sm opacity-80">{result.result ? "すべての評価を通過しました。" : "不一致の条件を確認してください。"}</p>
            </div>
          </div>
          {mode === "ui" ? (
            <ResultNode node={result} />
          ) : (
            <pre className="max-h-[32rem] overflow-auto rounded-2xl bg-[#1d1b20] p-4 font-mono text-xs leading-6 text-[#f5eff7]">
              {JSON.stringify(result, null, 2)}
            </pre>
          )}
        </>
      )}
    </Panel>
  );
}

export default function App() {
  const [data, setData] = useState<DataMap>({ city: "Tokyo", age: "25", is_active: "true" });
  const [tree, dispatch] = useReducer(logicReducer, initialTree);
  const [result, setResult] = useState<EvaluatedNode | null>(null);
  const fields = useMemo(() => Object.keys(data), [data]);

  return (
    <div className="min-h-dvh bg-[#fffbfe] text-[#1d1b20]">
      <header className="sticky top-0 z-20 border-b border-[#e7e0e8] bg-[#fffbfe]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-18 max-w-[1480px] items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-[14px] bg-[#6750a4] text-white shadow-sm">
              <Icon name="branch" size={21} />
            </span>
            <div>
              <p className="text-base font-bold tracking-[-0.01em]">Boolean Logic Checker</p>
              <p className="text-[11px] text-[#79747e]">Visual rule testing workspace</p>
            </div>
          </div>
          <span className="hidden rounded-full bg-[#eaddff] px-3 py-1.5 text-xs font-semibold text-[#4f378b] sm:block">Material 3</span>
        </div>
      </header>

      <main className="mx-auto max-w-[1480px] px-4 py-8 sm:px-8 sm:py-12">
        <div className="mb-8 max-w-2xl">
          <p className="mt-4 max-w-xl text-sm leading-7 text-[#625d65] sm:text-base">
            テストデータに対して複数の条件をAND / ORで組み合わせて判定できます。フォームとJSONの両方で編集でき、条件ごとの評価結果も確認できます。
          </p>
        </div>

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(340px,.78fr)_minmax(600px,1.35fr)]">
          <DataPanel data={data} onUpdate={setData} />
          <LogicPanel tree={tree} fields={fields} dispatch={dispatch} />
        </div>

        <div className="flex items-center justify-center py-7">
          <button
            onClick={() => setResult(evaluate(tree, data))}
            className="flex h-14 items-center gap-3 rounded-full bg-[#6750a4] px-8 text-sm font-bold text-white shadow-[0_5px_14px_rgba(103,80,164,.28)] transition hover:bg-[#5b458f] hover:shadow-[0_7px_18px_rgba(103,80,164,.34)] active:scale-[.98]"
          >
            <Icon name="play" size={20} />
            テストを実行
          </button>
        </div>

        <ResultPanel result={result} />
      </main>
    </div>
  );
}
