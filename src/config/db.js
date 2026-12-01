const { MongoClient, ServerApiVersion } = require("mongodb");

function createDbClient(mongoUri, dbName = "Style-Decor_DB") {
  const client = new MongoClient(mongoUri, {
    serverApi: {
      version: ServerApiVersion.v1,
      strict: true,
      deprecationErrors: true,
    },
  });

  let connected = false;

  async function connect() {
    if (!connected) {
      await client.connect();
      connected = true;
    }
    const db = client.db(dbName);
    const collections = {
      usersCollection: db.collection("users"),
      decoratorsCollection: db.collection("decorators"),
      coverageCollection: db.collection("coverageAreas"),
      reviewsCollection: db.collection("reviews"),
      servicesCollection: db.collection("services"),
      packagesCollection: db.collection("packages"),
      bookingsCollection: db.collection("bookings"),
      paymentsCollection: db.collection("payments"),
      contactsCollection: db.collection("contacts"),
      newsletterCollection: db.collection("newsletter"),
    };

    await ensureIndexes(collections);
    return { db, collections };
  }

  async function ensureIndexes(collections) {
    try {
      await collections.usersCollection.createIndex({ email: 1 }, { unique: true });
      await collections.paymentsCollection.createIndex(
        { transactionId: 1 },
        { unique: true, sparse: true }
      );
      await collections.bookingsCollection.createIndex({ userEmail: 1, createdAt: -1 });
      await collections.bookingsCollection.createIndex({ decoratorEmail: 1, status: 1 });
      await collections.bookingsCollection.createIndex({ status: 1 });
    } catch (err) {
      // Index creation warnings should not crash local startups if duplicate legacy docs exist
      console.warn("Index setup warning:", err.message);
    }
  }

  return { client, connect };
}

module.exports = { createDbClient };
