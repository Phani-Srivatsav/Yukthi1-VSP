const paths = {
  home: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z",
  calendar: "M4 6h16v15H4z M4 10h16 M8 3v5m8-5v5 M8 14h2m4 0h2m-8 3h2",
  upload: "M4 15v5h16v-5 M12 16V4m-4 4 4-4 4 4",
  requests: "M4 4h16v13H9l-5 4z M8 9h8m-8 4h5",
  payslip: "M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6m-6 4h6",
  people: "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M20 21v-2a4 4 0 0 0-3-4 M13.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z M16 4.2a3.5 3.5 0 0 1 0 6.6",
  settings: "M4 6h7m4 0h5M4 12h2m4 0h10M4 18h10m4 0h2M11 4v4M6 10v4m8 2v4",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "m6 6 12 12M18 6 6 18",
} as const;

export type WorkspaceIconName = keyof typeof paths;

export function WorkspaceIcon({ name }: { name: WorkspaceIconName }) {
  return <svg className="workspace-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
