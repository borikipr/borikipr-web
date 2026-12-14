import { notFound } from "next/navigation";

export default async function AdminDesignSystemPreview({ searchParams }: {
  searchParams: Promise<{ vista?: string }>;
}) {
  if (process.env.NODE_ENV === "development" && process.env.ADMIN_DESIGN_SYSTEM_PREVIEW === "1") {
    const { vista } = await searchParams;
    if (vista === "inventario") {
      const { default: InventoryPreview } = await import("./InventoryPreview");
      return <InventoryPreview />;
    }
    const { default: Gallery } = await import("./Gallery");
    return <Gallery followUps={vista === "seguimientos"} />;
  }
  notFound();
}
