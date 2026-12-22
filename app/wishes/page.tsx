import WishList from "@/components/WishList";

export const metadata = { title: "Wishes" };

export default function WishesPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-6 md:py-10">
      <WishList />
    </main>
  );
}