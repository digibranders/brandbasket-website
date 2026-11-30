"use client";

import { type ReactElement, useEffect, useId, useState } from "react";
import { useCurrency } from "@/components/currency/CurrencyProvider";
import { ECOMMERCE_INCLUDES, ECOMMERCE_MODULE_GROUPS, MODULE_HASH_PREFIX, moduleCopy } from "@/content/ecommerce";

function groupFromHash(hash: string): string | undefined {
  if (!hash.startsWith(MODULE_HASH_PREFIX)) return undefined;
  const id = hash.slice(MODULE_HASH_PREFIX.length);
  return ECOMMERCE_MODULE_GROUPS.some((group) => group.id === id) ? id : undefined;
}

/** The store's modules, one group at a time: the rail picks the group, and so does a `#modules-<id>` link elsewhere on the page. */
export function EcommerceModuleTabs(): ReactElement {
  const currency = useCurrency();
  const [activeId, setActiveId] = useState<string>(ECOMMERCE_MODULE_GROUPS[0]?.id ?? "");
  const panelId = useId();
  const active = ECOMMERCE_MODULE_GROUPS.find((group) => group.id === activeId) ?? ECOMMERCE_MODULE_GROUPS[0];

  useEffect(() => {
    function onHashChange(): void {
      const id = groupFromHash(window.location.hash);
      if (id !== undefined) setActiveId(id);
    }
    // A page opened at #modules-<id> (a shared link, a reload) shows that group straight away.
    onHashChange();
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  function pick(id: string): void {
    setActiveId(id);
    // Drop a module link's hash, so the same link opens its group again after the visitor has moved to another one.
    if (groupFromHash(window.location.hash) !== undefined) window.history.replaceState(null, "", window.location.pathname + window.location.search);
  }

  if (active === undefined) throw new Error("content/ecommerce.ts must list at least one module group");

  return (
    <div className="ecommerce-tabs">
      <div className="ecommerce-tabs-rail" role="group" aria-label="Module groups">
        {ECOMMERCE_MODULE_GROUPS.map((group) => (
          <button key={group.id} type="button" aria-pressed={group.id === active.id} aria-controls={panelId} onClick={() => pick(group.id)}>
            {group.name}
          </button>
        ))}
      </div>
      <div id={panelId} key={active.id} className="ecommerce-tabs-panel" aria-live="polite">
        <div className="ecommerce-tabs-intro">
          <h3>{active.title} <span className="pivot">{active.accent}</span></h3>
          {active.lede !== undefined ? <p>{active.lede}</p> : null}
          <p className="ecommerce-tabs-count"><b className="num">{active.modules.length}</b>{ECOMMERCE_INCLUDES.unit}</p>
        </div>
        <ul>
          {active.modules.map((module) => {
            const copy = moduleCopy(module, currency);
            return <li key={module.name}><strong>{copy.name}</strong><span>{copy.detail}</span></li>;
          })}
        </ul>
      </div>
    </div>
  );
}
