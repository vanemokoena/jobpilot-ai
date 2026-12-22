import { Icon } from "./Icon";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth">
      <aside className="auth-hero">
        {["code", "chart", "briefcase", "file", "sparkles", "shield"].map((n, i) => <span key={n} className={`float f${i + 1}`} aria-hidden="true"><Icon n={n} size={24} /></span>)}
        <div className="auth-copy">
          <div className="logo">Job<span>Pilot</span> AI</div>
          <h2>Land your first tech role, faster.</h2>
          <p>Live vacancies scored against your real qualifications, with a tailored CV and cover letter in one click.</p>
          <img src="/login-hero.png" alt="" width={252} height={137} />
          <ul className="perks">
            <li><Icon n="check" size={16} /> Honest match scores with reasons</li>
            <li><Icon n="check" size={16} /> CVs built only from your own details</li>
            <li><Icon n="check" size={16} /> Nothing is ever sent without you</li>
          </ul>
        </div>
      </aside>
      <main className="auth-form">{children}</main>
    </div>
  );
}
