import { PrismaClient } from '@prisma/client';
import { readFile } from 'fs/promises';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const prisma = new PrismaClient();

async function main() {
  try {
    console.log('Starting database seeding...');

    // Resolve paths to the 4 JSON data files in ../data/
    const soilTypesPath = path.join(__dirname, '../data/soil_types.json');
    const landUsePath = path.join(__dirname, '../data/land_use.json');
    const stateCropsPath = path.join(__dirname, '../data/state_crops.json');
    const cropProfitabilityPath = path.join(__dirname, '../data/crop_profitability.json');

    // Read and parse JSON datasets
    console.log('Reading JSON dataset files from ../data/...');
    const soilTypesData = JSON.parse(await readFile(soilTypesPath, 'utf-8'));
    const landUseData = JSON.parse(await readFile(landUsePath, 'utf-8'));
    const stateCropsData = JSON.parse(await readFile(stateCropsPath, 'utf-8'));
    const cropProfitabilityData = JSON.parse(await readFile(cropProfitabilityPath, 'utf-8'));

    // 1. SoilType (soil_types.json)
    console.log(`Seeding SoilType from soil_types.json (${soilTypesData.length} records)...`);
    await prisma.$transaction([
      prisma.soilType.deleteMany(),
      prisma.soilType.createMany({ data: soilTypesData }),
    ]);
    console.log(`✓ SoilType seeded successfully: ${soilTypesData.length} records inserted.`);

    // 2. LandUse (land_use.json)
    console.log(`Seeding LandUse from land_use.json (${landUseData.length} records)...`);
    await prisma.$transaction([
      prisma.landUse.deleteMany(),
      prisma.landUse.createMany({ data: landUseData }),
    ]);
    console.log(`✓ LandUse seeded successfully: ${landUseData.length} records inserted.`);

    // 3. StateCrop (state_crops.json)
    console.log(`Seeding StateCrop from state_crops.json (${stateCropsData.length} records)...`);
    await prisma.$transaction([
      prisma.stateCrop.deleteMany(),
      prisma.stateCrop.createMany({ data: stateCropsData }),
    ]);
    console.log(`✓ StateCrop seeded successfully: ${stateCropsData.length} records inserted.`);

    // 4. CropProfitability (crop_profitability.json)
    console.log(`Seeding CropProfitability from crop_profitability.json (${cropProfitabilityData.length} records)...`);
    await prisma.$transaction([
      prisma.cropProfitability.deleteMany(),
      prisma.cropProfitability.createMany({ data: cropProfitabilityData }),
    ]);
    console.log(`✓ CropProfitability seeded successfully: ${cropProfitabilityData.length} records inserted.`);

    console.log('Database seeding completed successfully.');
  } catch (error) {
    console.error('Error occurred during database seeding:', error.message || error);
    throw error;
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('Seed script failed:', error.message || error);
    await prisma.$disconnect();
    process.exit(1);
  });
