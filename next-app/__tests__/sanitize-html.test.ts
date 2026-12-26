import { sanitizeFeedbackHtml } from "../lib/sanitize-html";

describe("sanitizeFeedbackHtml", () => {
  it("preserves safe TipTap formatting tags", () => {
    const input = "<p><strong>Bravo!</strong> Keep practicing <em>les verbes</em>.</p><ul><li>Item 1</li></ul><br>";
    expect(sanitizeFeedbackHtml(input)).toBe(
      "<p><strong>Bravo!</strong> Keep practicing <em>les verbes</em>.</p><ul><li>Item 1</li></ul><br />"
    );
  });

  it("strips script, style, iframe, and svg elements with their contents", () => {
    const input =
      '<p>Hello</p><script>alert("xss")</script><style>body{display:none}</style><iframe src="https://evil.com">bad</iframe><svg onload="alert(1)"><path/></svg>';
    expect(sanitizeFeedbackHtml(input)).toBe("<p>Hello</p>");
  });

  it("strips all HTML attributes including event handlers from allowlisted tags", () => {
    const input = '<p onclick="alert(1)" style="color:red"><strong onmouseover="evil()">Safe</strong></p>';
    expect(sanitizeFeedbackHtml(input)).toBe("<p><strong>Safe</strong></p>");
  });

  it("strips disallowed tags like img and a while preserving safe inner text", () => {
    const input = '<p><img src=x onerror=alert(1)><a href="javascript:alert(1)">Click</a></p>';
    expect(sanitizeFeedbackHtml(input)).toBe("<p>Click</p>");
  });

  it("strips HTML comments", () => {
    expect(sanitizeFeedbackHtml("<p>Hi<!-- hidden --></p>")).toBe("<p>Hi</p>");
  });

  it("defeats nested tag reconstruction attempts", () => {
    const input = "<scr<script>ipt>alert(1)</scr</script>ipt>";
    const output = sanitizeFeedbackHtml(input);
    expect(output.toLowerCase()).not.toContain("<script");
  });
});
