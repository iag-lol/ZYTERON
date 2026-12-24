import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  configuredRequestOrigins,
  isAllowedMutationOrigin,
  isFlowExternalRoute,
  isUnsafeHttpMethod,
  originMatchesRequestHost,
} from "./request-origin";

describe("request origin security", () => {
  it("accepts an exact same-origin mutation", () => {
    assert.equal(
      isAllowedMutationOrigin({
        requestOrigin: "https://www.zyteron.cl",
        origin: "https://www.zyteron.cl",
      }),
      true,
    );
  });

  it("rejects cross-origin and merely same-site subdomains", () => {
    for (const origin of ["https://evil.example", "https://admin.zyteron.cl"]) {
      assert.equal(
        isAllowedMutationOrigin({
          requestOrigin: "https://www.zyteron.cl",
          origin,
          secFetchSite: "cross-site",
        }),
        false,
        origin,
      );
    }

    assert.equal(
      isAllowedMutationOrigin({
        requestOrigin: "https://www.zyteron.cl",
        origin: "null",
        secFetchSite: "same-origin",
      }),
      false,
    );
  });

  it("uses Referer or Sec-Fetch-Site only when Origin is absent", () => {
    assert.equal(
      isAllowedMutationOrigin({
        requestOrigin: "https://www.zyteron.cl",
        referer: "https://www.zyteron.cl/admin/clientes",
      }),
      true,
    );
    assert.equal(
      isAllowedMutationOrigin({
        requestOrigin: "https://www.zyteron.cl",
        secFetchSite: "same-origin",
      }),
      true,
    );
    assert.equal(
      isAllowedMutationOrigin({
        requestOrigin: "https://www.zyteron.cl",
      }),
      false,
    );
  });

  it("allows explicit deployment origins and non-cookie Bearer clients", () => {
    assert.equal(
      isAllowedMutationOrigin({
        requestOrigin: "http://localhost:3000",
        origin: "https://www.zyteron.cl",
        allowedOrigins: ["https://www.zyteron.cl"],
      }),
      true,
    );
    assert.equal(
      isAllowedMutationOrigin({
        requestOrigin: "https://www.zyteron.cl",
        origin: "https://evil.example",
        hasBearerAuthorization: true,
      }),
      true,
    );
  });

  it("recognizes unsafe methods and only the explicit Flow routes", () => {
    assert.equal(isUnsafeHttpMethod("POST"), true);
    assert.equal(isUnsafeHttpMethod("GET"), false);
    assert.equal(isFlowExternalRoute("/api/portal/payments/quotes/flow/confirmation"), true);
    assert.equal(isFlowExternalRoute("/api/portal/payments/quotes/flow/create"), false);
  });

  it("normalizes configured origins and rejects non-http schemes", () => {
    assert.deepEqual(
      configuredRequestOrigins({
        NEXTAUTH_URL: "https://www.zyteron.cl/login",
        NEXT_PUBLIC_SITE_URL: "javascript:alert(1)",
        PUBLIC_SITE_URL: "http://localhost:3000/",
      }),
      ["https://www.zyteron.cl", "http://localhost:3000"],
    );
  });
});

describe("receivable Flow routes", () => {
  it("permits the configured public origin behind an internal HTTP proxy", () => {
    const requestOrigin = "http://zyteron:10000",
      allowedOrigins = [...configuredRequestOrigins({ NEXTAUTH_URL: "https://www.zyteron.cl" })];
    assert.equal(
      isAllowedMutationOrigin({ requestOrigin, origin: "https://www.zyteron.cl", allowedOrigins }),
      true,
    );
    assert.equal(
      isAllowedMutationOrigin({
        requestOrigin,
        origin: "https://attacker.invalid",
        allowedOrigins,
      }),
      false,
    );
  });
  it("only exempts provider callbacks from browser CSRF checks", () => {
    assert.equal(isFlowExternalRoute("/api/portal/payments/receivables/flow/confirmation"), true);
    assert.equal(isFlowExternalRoute("/api/portal/payments/receivables/flow/return"), true);
    assert.equal(isFlowExternalRoute("/api/portal/payments/invoices/flow/confirmation"), true);
    assert.equal(isFlowExternalRoute("/api/portal/payments/invoices/flow/return"), true);
    assert.equal(isFlowExternalRoute("/api/portal/payments/receivables/bill/flow"), false);
  });
});

describe("origin matches the host the browser actually used", () => {
  it("accepts localhost, 127.0.0.1, LAN addresses and proxied hosts", () => {
    for (const [origin, host, forwardedHost] of [
      ["http://127.0.0.1:3111", "127.0.0.1:3111", null],
      ["http://192.168.10.31:3111", "192.168.10.31:3111", null],
      ["https://zyteron.cl", "internal:10000", "zyteron.cl"],
      ["https://www.zyteron.cl", "internal:10000", "www.zyteron.cl, proxy.internal"],
    ] as const)
      assert.equal(originMatchesRequestHost({ origin, host, forwardedHost }), true, origin);
  });

  it("rejects other sites, missing or malformed origins", () => {
    for (const origin of ["https://evil.example", "null", "", null, "javascript:alert(1)"])
      assert.equal(
        originMatchesRequestHost({ origin, host: "www.zyteron.cl", forwardedHost: "www.zyteron.cl" }),
        false,
        String(origin),
      );
    assert.equal(
      originMatchesRequestHost({ origin: "https://www.zyteron.cl", host: "evil.example" }),
      false,
    );
  });
});
