import { Suspense } from "react";
import { Room } from "@/components/Room";

export const metadata = { title: "Lock-in — room" };

export default function RoomPage() {
  return (
    <Suspense fallback={<main className="wrap"><p className="muted center" style={{ marginTop: 80 }}>Finding your seat…</p></main>}>
      <Room />
    </Suspense>
  );
}
