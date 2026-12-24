import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createAbxContext, runAbx } from "../core/abx/engine";
import { selectHeads } from "../core/abx/registry";
import { decideFromScore } from "../core/abx/scoring";

describe("Isabella Zero Trust", () => {
  test("una identidad ausente no permite decisiones", async () => {
    const result = await runAbx(createAbxContext({ input: "Hola", principal: "", tenantId: "" }));
    assert.equal(result.decision, "reject");
    assert.equal(result.iterations, 0);
  });
  test("las capacidades desconocidas no usan un nodo de respaldo", async () => {
    assert.equal(selectHeads(["unknown:execute"]).length, 0);
    const result = await runAbx(createAbxContext({ input: "Hola", principal: "owner", tenantId: "owner", requestedCapabilities: ["unknown:execute"] }));
    assert.equal(result.decision, "reject");
  });
  test("el cliente no puede autoaprobar riesgo humano", async () => {
    const result = await runAbx(createAbxContext({ input: "Hola", principal: "owner", tenantId: "owner", requestedCapabilities: ["human:approval"] }));
    assert.equal(result.decision, "reject");
  });
  test("una violación nunca se compromete aunque el puntaje sea alto", () => {
    assert.equal(decideFromScore(1, true), "repair");
    assert.equal(decideFromScore(0.5, true), "reject");
  });
  test("las evaluaciones no inventan pruebas ejecutadas", async () => {
    const result = await runAbx(createAbxContext({ input: "Explica la arquitectura de Isabella", principal: "owner", tenantId: "owner" }));
    assert.ok(result.proposals.length > 0);
    assert.equal(result.proposals.flatMap((p) => p.evidence).some((e) => e.kind === "test"), false);
  });
});