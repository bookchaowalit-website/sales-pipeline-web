import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";
import { SEED, pipelineTotal } from "@/lib/deals";

const thb = new Intl.NumberFormat("en-US", { style: "currency", currency: "THB", maximumFractionDigits: 0 });

describe("home page on the App shell", () => {
  it("renders the sample deals, their total, the honest note and the hub links", () => {
    const html = renderToString(<Home />);
    expect(html).toContain("Deal Desk");
    expect(html).toContain("All deals");
    for (const deal of SEED) expect(html).toContain(deal.company);
    expect(html).toContain(thb.format(pipelineTotal(SEED)));
    expect(html).toContain("Reset sample data");
    expect(html).toContain("does not send email, create a forecast, or connect to a CRM");
    expect(html).toContain('href="https://bookchaowalit.com/"');
    expect(html).not.toContain("RESET SAMPLE");
  });
});
