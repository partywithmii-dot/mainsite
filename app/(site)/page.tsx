import { listRentalItems } from "@/lib/db/rental-items";
import { listGalleryPhotos } from "@/lib/db/gallery";
import { listPhotoboothPackages } from "@/lib/db/photobooth";
import { listHeroImages } from "@/lib/db/hero-images";
import { listPhotoboothVideos } from "@/lib/db/photobooth-videos";
import SitePage from "@/components/site/SitePage";

export default async function Home() {
  const [rentalItems, galleryPhotos, photoboothPackages, heroImages, photoboothVideos] =
    await Promise.all([
      listRentalItems(),
      listGalleryPhotos(),
      listPhotoboothPackages(),
      listHeroImages(),
      listPhotoboothVideos(),
    ]);

  return (
    <SitePage
      rentalItems={rentalItems.filter((i) => i.active)}
      galleryPhotos={galleryPhotos.filter((g) => g.active)}
      photoboothPackages={photoboothPackages.filter((p) => p.active)}
      heroImages={heroImages.filter((h) => h.active)}
      photoboothVideos={photoboothVideos.filter((v) => v.active)}
    />
  );
}
