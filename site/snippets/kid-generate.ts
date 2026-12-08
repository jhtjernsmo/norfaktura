import { kid } from "norfaktura";

kid.generate("1001", "mod10");       // => "10017"
kid.generate("1001", "mod11");       // => "10014"
kid.generate("2026 001", "mod10");   // => "20260014"
kid.generate("6", "mod11");          // => "6-"
