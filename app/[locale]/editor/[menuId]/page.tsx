import { MenuEditor } from "@/components/editor/MenuEditor";

export default function EditorPage({ params }: { params: { menuId: string } }) {
  return <MenuEditor menuId={params.menuId} />;
}
