// @network
import { canReceiveEhf } from "norfaktura/elma";

const result = await canReceiveEhf("974760673", { timeoutMs: 5000 });
result.canReceive;     // => true
result.participantId;  // => "0192:974760673"
result.smpUrl;         // => "https://smp.elma-smp.no/"
