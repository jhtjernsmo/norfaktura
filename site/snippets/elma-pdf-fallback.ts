// @network
import { canReceiveEhf, ElmaLookupError } from "norfaktura/elma";

type Channel = "ehf" | "pdf" | "retry";

async function deliveryChannel(orgNr: string): Promise<Channel> {
  try {
    const { canReceive } = await canReceiveEhf(orgNr, { timeoutMs: 5000 });
    return canReceive ? "ehf" : "pdf";
  } catch (error) {
    // TIMEOUT, DNS_ERROR, SMP_ERROR ...: try again later.
    if (error instanceof ElmaLookupError) return "retry";
    throw error; // an invalid org.nr is a bug in the caller
  }
}

await deliveryChannel("974760673"); // => "ehf"
