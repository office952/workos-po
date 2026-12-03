import { publicFaultCode } from "./ops/httpSecurity.js";
import { startWorkosApi } from "./startApi.js";

try {
  await startWorkosApi();
} catch (error) {
  console.error(publicFaultCode(error));
  process.exit(1);
}
