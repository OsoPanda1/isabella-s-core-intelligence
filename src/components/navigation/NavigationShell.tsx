/**
 * NavigationShell
 *
 * Shell que envuelve toda la interfaz.
 * Contiene: barra superior, triggers, overlays, paneles.
 * Los paneles se despliegan desde sus lados correspondientes.
 */

import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { lovable } from "@/integrations/lovable";
import { NavigationStateProvider } from "./NavigationStateProvider";
import { NavigationTrigger } from "./NavigationTrigger";
import { NavigationPanel } from "./NavigationPanel";
import { ContextNavbar } from "./ContextNavbar";
import { WorkspaceNavbar } from "./WorkspaceNavbar";
import { GovernanceNavbar } from "./GovernanceNavbar";
import { MonetizationNavbar } from "./MonetizationNavbar";

interface NavigationShellProps {
  children: ReactNode;
  projectName?: string;
  territory?: string;
  userName?: string;
}

export function NavigationShell({
  children,
  projectName = "Mineral del Monte",
  territory = "Hidalgo",
  userName = "Edwin",
}: NavigationShellProps) {
  const { user, displayName, loading, signOut } = useAuth();
  const [authError, setAuthError] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  async function signIn() {
    setSigningIn(true); setAuthError("");
    try {
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
      if (result.error) throw result.error;
    } catch { setAuthError("No se pudo iniciar sesión. Comprueba la disponibilidad de Lovable Cloud."); }
    finally { setSigningIn(false); }
  }
  return (
    <NavigationStateProvider>
      <div className="nav-shell">
        {/* Top bar */}
        <header className="nav-topbar">
          <div className="nav-topbar-left">
            <span className="nav-topbar-logo">◉</span>
            <span className="nav-topbar-brand">Isabella</span>
            <span className="nav-topbar-separator">·</span>
            <span className="nav-topbar-context">
              {projectName} · {territory}
            </span>
          </div>

          <div className="nav-topbar-center">
            <Link to="/abx" className="nav-search-trigger">ABX</Link>
            <Link to="/catalog" className="nav-search-trigger">Catálogo API</Link>
          </div>

          <div className="nav-topbar-right">
            <span className="nav-topbar-status">
              <span className={user ? "status-dot active" : "status-dot"} />
              {loading ? "Validando sesión" : user ? "Sesión autenticada" : "Sin sesión"}
            </span>
            {user ? <button className="nav-topbar-user" onClick={() => { void signOut(); }} aria-label="Cerrar sesión"><span className="user-avatar">{(displayName ?? "U").charAt(0)}</span><span className="user-name">Cerrar sesión</span></button> : <button className="nav-topbar-user" disabled={loading || signingIn} onClick={() => { void signIn(); }}>{signingIn ? "Conectando…" : "Iniciar sesión con Google"}</button>}
          </div>
        </header>

        {/* Navigation triggers */}
        <div className="nav-triggers">
          <div className="nav-triggers-left">
            <NavigationTrigger navbarId="context" />
            <NavigationTrigger navbarId="workspace" />
            <NavigationTrigger navbarId="governance" />
          </div>
          <div className="nav-triggers-right">
            <NavigationTrigger navbarId="monetization" />
          </div>
        </div>

        {/* Navigation panels */}
        <NavigationPanel navbarId="context">
          <ContextNavbar />
        </NavigationPanel>

        <NavigationPanel navbarId="workspace">
          <WorkspaceNavbar />
        </NavigationPanel>

        <NavigationPanel navbarId="governance">
          <GovernanceNavbar />
        </NavigationPanel>

        <NavigationPanel navbarId="monetization">
          <MonetizationNavbar />
        </NavigationPanel>

        {/* Main content */}
        <main className="nav-main">{authError && <p role="alert" className="p-4 text-destructive">{authError}</p>}{children}</main>

        {/* Accessible announcement region */}
        <div
          id="nav-announcement"
          className="sr-only"
          aria-live="polite"
          aria-atomic="true"
        />
      </div>
    </NavigationStateProvider>
  );
}
