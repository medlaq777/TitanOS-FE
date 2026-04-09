import { render, screen } from "@testing-library/react";
import { Button } from "@/components/ui/button";

describe("Button", () => {
  it("renders children", () => {
    render(<Button type="button">Save</Button>);
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
  });

  it("can be disabled", () => {
    render(
      <Button type="button" disabled>
        Off
      </Button>
    );
    expect(screen.getByRole("button")).toBeDisabled();
  });
});
