"use client";

import Image from "next/image";
import { type ReactElement, useState } from "react";
import { useCurrency } from "@/components/currency/CurrencyProvider";
import { ECOMMERCE_SAMPLE_STORE } from "@/content/ecommerce";
import { formatMoney } from "@/lib/currency";

const NAME_MAX = 22;

/** The hero's sample shop. Its address bar is a field: the shop's logo and banner take the name the visitor types. */
export function EcommerceStorePreview(): ReactElement {
  const currency = useCurrency();
  const [typed, setTyped] = useState("");
  const name = typed.trim() || ECOMMERCE_SAMPLE_STORE.fallbackName;

  return (
    <div className="ecommerce-shop">
      <div className="ecommerce-shop-bar">
        <span className="ecommerce-shop-dots" aria-hidden="true"><i /><i /><i /></span>
        <label className="ecommerce-shop-url">
          <span className="sr-only">{ECOMMERCE_SAMPLE_STORE.label}</span>
          <input type="text" value={typed} maxLength={NAME_MAX} placeholder={ECOMMERCE_SAMPLE_STORE.placeholder} size={typed.length || ECOMMERCE_SAMPLE_STORE.placeholder.length} autoComplete="off" spellCheck={false} onChange={(event) => setTyped(event.target.value)} />
          <span aria-hidden="true">{ECOMMERCE_SAMPLE_STORE.suffix[currency]}</span>
        </label>
        <span className="ecommerce-shop-tag">{ECOMMERCE_SAMPLE_STORE.tag}</span>
      </div>
      {/* The shop below is a picture of a store, not a second navigation: assistive tech gets the field and skips the rest. */}
      <div aria-hidden="true">
        <div className="ecommerce-shop-nav">
          <strong>{name}</strong>
          {ECOMMERCE_SAMPLE_STORE.nav.map((item) => <span key={item}>{item}</span>)}
          <span className="ecommerce-shop-cart">{ECOMMERCE_SAMPLE_STORE.cart} <b>1</b></span>
        </div>
        <div className="ecommerce-shop-banner">
          <Image src={ECOMMERCE_SAMPLE_STORE.banner} alt="" width={1264} height={848} sizes="(min-width: 960px) 46vw, 100vw" priority />
          <p>{name}<small>{ECOMMERCE_SAMPLE_STORE.open}</small></p>
        </div>
        <ul className="ecommerce-shop-tiles">
          {ECOMMERCE_SAMPLE_STORE.products.map((product) => (
            <li key={product.name}>
              <Image src={product.image} alt="" width={500} height={500} sizes="(min-width: 960px) 11vw, 45vw" />
              <b>{product.name}</b>
              <span className="num">{formatMoney(product.price[currency], currency)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
