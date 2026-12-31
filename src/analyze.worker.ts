import { analyze } from "./analysis";
onmessage = ({ data }) => postMessage(analyze(data.samples, data.rate));
