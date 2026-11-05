import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GAP_DEFINITION } from "@/lib/gap-definition";

// docs/api_contract.md is a checked-in copy of the backend repo's contract. If this fails
// the wording drifted: re-sync with `cp ../Saif1/docs/api_contract.md docs/api_contract.md`
// and then update src/lib/gap-definition.ts to the contract's text (verbatim, never reworded).
describe("GAP_DEFINITION", () => {
  it("appears verbatim in the checked-in copy of the backend contract", () => {
    const contract = readFileSync(new URL("../../docs/api_contract.md", import.meta.url), "utf8");
    expect(contract).toContain(GAP_DEFINITION);
  });
});
