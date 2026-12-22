import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { SocietyLogo } from "./SocietyLogo";

describe("SocietyLogo", () => {
  it("shows up to three letters of the acronym, upper-cased", () => {
    const { container } = render(<SocietyLogo society={{ name: "Robotics Club", acronym: "rac" }} />);
    expect(container).toHaveTextContent("RAC");
  });

  it("falls back to the name, then a placeholder", () => {
    expect(render(<SocietyLogo society={{ name: "Debate Society" }} />).container).toHaveTextContent("DEB");
    expect(render(<SocietyLogo society={{}} />).container).toHaveTextContent("?");
  });

  it("gives the same society the same colour every time", () => {
    const a = render(<SocietyLogo society={{ name: "Robotics Club", acronym: "RAC" }} />).container.firstElementChild!.className;
    const b = render(<SocietyLogo society={{ name: "Robotics Club", acronym: "RAC" }} />).container.firstElementChild!.className;
    expect(a).toBe(b);
  });
});
