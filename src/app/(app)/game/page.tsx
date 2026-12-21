import { PageHeader } from "@/components/app/ui";
import FormForge from "@/game/FormForge";

export const metadata = { title: "FormForge 3D" };
export const dynamic = "force-dynamic";

export default function GamePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="FormForge 3D"
        description="The original Chair-to-Stand tempo game: hold to descend, release to rise. Depth and tempo graded with the book's traffic lights."
      />
      <FormForge />
    </div>
  );
}
