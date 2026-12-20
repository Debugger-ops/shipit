import { describe, expect, it } from "vitest";
import { cleanGithubUser, httpUrl, parseGithubRepo, validatePassword, validateUsername } from "@/lib/validation";

describe("validateUsername", () => {
  it.each(["ab", "a b", "UPPER!", "x".repeat(31), "has.dot"])("rejects %s", (u) => expect(validateUsername(u)).not.toBeNull());
  it.each(["abc", "vivek_p", "a-b-c", "user123"])("accepts %s", (u) => expect(validateUsername(u)).toBeNull());
  it("rejects reserved names", () => { expect(validateUsername("admin")).toMatch(/reserved/); expect(validateUsername("Dashboard")).toMatch(/reserved/); });
});

describe("validatePassword", () => {
  it("enforces length", () => expect(validatePassword("short")).toMatch(/8 characters/));
  it("caps at bcrypt's 72 bytes", () => expect(validatePassword("a1".repeat(40))).toMatch(/72/));
  it("counts bytes not characters", () => expect(validatePassword("é".repeat(40))).toMatch(/72/));
  it("rejects common and repeated", () => { expect(validatePassword("Password1")).toMatch(/common/); expect(validatePassword("aaaaaaaaaa")).toMatch(/repeated/); });
  it("rejects username as password", () => expect(validatePassword("vivekpant", "VivekPant")).toMatch(/username/));
  it("accepts a good one", () => expect(validatePassword("correct horse battery")).toBeNull());
});

describe("httpUrl", () => {
  it("allows http(s)", () => { expect(httpUrl("https://a.com/x")).toBe("https://a.com/x"); expect(httpUrl("http://a.com")).toBe("http://a.com/"); });
  it("blocks other schemes and junk", () => { for (const u of ["javascript:alert(1)", "data:text/html,x", "ftp://a.com", "nope", ""]) expect(httpUrl(u)).toBe(""); });
});

describe("parseGithubRepo", () => {
  it("parses common forms", () => {
    expect(parseGithubRepo("https://github.com/octo/hello")).toEqual({ owner: "octo", repo: "hello" });
    expect(parseGithubRepo("https://github.com/octo/hello.git")).toEqual({ owner: "octo", repo: "hello" });
    expect(parseGithubRepo("https://www.github.com/octo/hello/tree/main/src")).toEqual({ owner: "octo", repo: "hello" });
  });
  it("rejects look-alikes and incomplete URLs", () => {
    for (const u of ["https://github.com/octo", "https://evil.com/octo/hello", "http://github.com/octo/hello", "https://github.com.evil.io/a/b", "https://github.com/-bad/x", "not a url"])
      expect(parseGithubRepo(u)).toBeNull();
  });
});

it("cleanGithubUser strips junk", () => expect(cleanGithubUser("oc to/<script>")).toBe("octoscript"));
