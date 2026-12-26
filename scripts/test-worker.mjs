import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

// If the controller dies first, its workers can still be using this directory.
if (process.env.POTTERY_TEST_RUN !== tmpdir()) throw Error("Missing Pottery test directory");
writeFileSync(join(tmpdir(), "worker-" + process.pid), "");
