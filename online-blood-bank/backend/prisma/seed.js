const prisma = require('../src/config/db');

async function main() {
  const daysFromNow = (days) => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + days);
    return d;
  };

  await prisma.bloodDeposit.createMany({
    data: [
      {
        bagNumber: 'BAG-1001',
        bloodGroup: 'O_POS',
        units: 4,
        storageArea: 'Main Bank - Fridge A1',
        storageDate: new Date(),
        expiryDate: daysFromNow(35),
        status: 'AVAILABLE',
        donorName: 'Rohan Das',
        donorContact: '9830011122',
      },
      {
        bagNumber: 'BAG-1002',
        bloodGroup: 'A_POS',
        units: 3,
        storageArea: 'Main Bank - Fridge A2',
        storageDate: new Date(),
        expiryDate: daysFromNow(30),
        status: 'AVAILABLE',
        donorName: 'Ananya Sen',
        donorContact: '9830022233',
      },
      {
        bagNumber: 'BAG-1003',
        bloodGroup: 'B_NEG',
        units: 2,
        storageArea: 'Cold Room - Rack B1',
        storageDate: new Date(),
        expiryDate: daysFromNow(20),
        status: 'AVAILABLE',
        donorName: 'Vikram Roy',
        donorContact: '9830033344',
      },
    ],
    skipDuplicates: true,
  });

  const existingEmergency = await prisma.emergencyRequest.findFirst({
    where: {
      patientName: 'Suman Chatterjee',
      contactPhone: '9830044455',
      bloodGroup: 'B_NEG',
      isFulfilled: false,
    },
  });
  if (!existingEmergency) {
    await prisma.emergencyRequest.create({
      data: {
        patientName: 'Suman Chatterjee',
        contactPhone: '9830044455',
        bloodGroup: 'B_NEG',
        unitsNeeded: 2,
        location: 'Apollo Multispecialty, Kolkata',
        urgency: 'CRITICAL',
      },
    });
  }

  console.log('Seed completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
