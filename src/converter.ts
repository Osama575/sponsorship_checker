import fs from "fs";
import csv from "csv-parser";

const INPUT = "./2025-06-24_-_Worker_and_Temporary_Worker.csv";
const OUTPUT = "./sponsorshipList.json";

async function run() {
  const companies: string[] = [];
  fs.createReadStream(INPUT)
    .pipe(csv())
    .on("data", (row: Record<string, string>) => {
      const name = row["Organisation Name"]?.trim();
      if (name) companies.push(name);
    })
    .on("end", () => {
      fs.writeFileSync(OUTPUT, JSON.stringify(companies, null, 2), "utf-8");
      console.log(`👉 ${OUTPUT} created (${companies.length} entries)`);
    });
}

run();
