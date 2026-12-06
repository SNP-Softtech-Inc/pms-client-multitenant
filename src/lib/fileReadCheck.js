// Files the browser lists but will not let the page read (v1.20.0; the same
// helper is in the admin app as of its v1.93.0).
//
// A folder upload first gets a list of files, then reads them to zip them.
// The browser can list a file and still refuse to read it. Chrome does this
// for folders dragged straight out of a .zip that Windows shows as a folder,
// and for protected system folders such as AppData or Temp:
//
//   SecurityError: Failed to execute 'getFile' on 'FileSystemFileHandle':
//   An attempt was made to break through the security policy of the user agent.
//
// Until this version that error only reached the console. A refused drop
// did nothing at all, and a refused read while zipping stopped the upload
// with no message. These helpers find such files up front and put the
// error into words a person can act on.

const READ_ERROR_NAMES = Object.freeze([
  "SecurityError",
  "NotAllowedError",
  "NotReadableError",
  "NotFoundError",
  "EncodingError",
]);

// How many file names a message lists before "and N more".
const NAMES_SHOWN = 3;

const EXTRACT_HINT =
  "If the folder came from a .zip file, right-click the .zip, choose Extract All, " +
  "move the extracted folder to Desktop or Documents, then try again.";

// The DOMException names browsers use when a listed file cannot be read.
export const isFileReadError = (error) => READ_ERROR_NAMES.includes(error?.name);

// { title, description } for a toast or an alert. Never the browser's own
// wording, which means nothing to the person uploading.
export function describeFileReadError(error) {
  switch (error?.name) {
    case "SecurityError":
    case "NotAllowedError":
      return {
        title: "The browser blocked access to these files",
        description:
          "This happens when files are dragged straight out of a .zip file, or from a " +
          `protected system folder such as AppData or Temp. ${EXTRACT_HINT}`,
      };
    case "NotReadableError":
      return {
        title: "Some files could not be read",
        description:
          "They may be open in another program, still downloading or syncing, or changed " +
          "after you chose them. Close them, let any download or sync finish, then choose " +
          "the folder again.",
      };
    case "NotFoundError":
      return {
        title: "Some files are no longer there",
        description:
          "They were moved, renamed or deleted after you chose them. Choose the folder again.",
      };
    default:
      return {
        title: "Some files could not be read",
        description: EXTRACT_HINT,
      };
  }
}

// The first byte only: enough for the browser to open the file, so a
// refused file fails here in moments rather than partway through zipping.
// An empty file has nothing to read and always passes.
const readFirstByte = (file) =>
  new Promise((resolve, reject) => {
    const part = file.slice(0, 1);
    if (typeof part.arrayBuffer === "function") {
      part.arrayBuffer().then(resolve, reject);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(part);
  });

// [{ path, error }] for every item whose file cannot be read, sorted by path.
// Items default to the drawers' staged shape, { file, relativePath }.
export async function findUnreadableFiles(
  items,
  { pathOf = (i) => i.relativePath, fileOf = (i) => i.file, concurrency = 8 } = {},
) {
  const unreadable = [];
  let next = 0;

  const worker = async () => {
    while (next < items.length) {
      const item = items[next++];
      try {
        await readFirstByte(fileOf(item));
      } catch (error) {
        unreadable.push({ path: pathOf(item), error });
      }
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, worker),
  );

  return unreadable.sort((a, b) => a.path.localeCompare(b.path));
}

// One message for a list from findUnreadableFiles: which files, why, and
// what to do. The first file's error decides the explanation.
export function unreadableMessage(unreadable) {
  const { title, description } = describeFileReadError(unreadable[0]?.error);
  const shown = unreadable.slice(0, NAMES_SHOWN).map((u) => u.path);
  const more = unreadable.length - shown.length;
  const count = `${unreadable.length} file${unreadable.length === 1 ? "" : "s"}`;

  return {
    title,
    description: `${count} could not be read: ${shown.join(", ")}${
      more > 0 ? ` and ${more} more` : ""
    }. ${description}`,
  };
}
