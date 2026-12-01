import { describe, expect, it } from "vitest";
import { maskPhone, toApiPhone } from "./phone.utils";

describe("phone.utils", () => {
  it("aplica máscara", () => expect(maskPhone("11912345678")).toBe("(11) 91234-5678"));
  it("prefixa 55", () => expect(toApiPhone("(11) 91234-5678")).toBe("5511912345678"));
  it("mantém número com DDI", () => expect(toApiPhone("5511912345678")).toBe("5511912345678"));
});
