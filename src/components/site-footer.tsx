import { getSchoolInfo } from "@/lib/public-data";

export async function SiteFooter() {
  const school = await getSchoolInfo();
  return (
    <footer className="mt-12 bg-gray-900 px-4 py-8 text-center text-sm text-gray-300">
      <p>{school.name}</p>
      <p>
        {school.address} · {school.phone}
      </p>
    </footer>
  );
}
