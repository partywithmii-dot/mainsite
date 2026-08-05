import { listRentalItems } from "@/lib/db/rental-items";
import { listGalleryPhotos } from "@/lib/db/gallery";
import { listPhotoboothPackages } from "@/lib/db/photobooth";
import SitePage from "@/components/site/SitePage";

export default async function Home() {
  const [rentalItems, galleryPhotos, photoboothPackages] = await Promise.all([
    listRentalItems(),
    listGalleryPhotos(),
    listPhotoboothPackages(),
  ]);

  return (
    <SitePage
      rentalItems={rentalItems.filter((i) => i.active)}
      galleryPhotos={galleryPhotos.filter((g) => g.active)}
      photoboothPackages={photoboothPackages.filter((p) => p.active)}
    />
  );
}
