type UploadAreaProps = {
  onFilesSelected: (files: FileList) => void;
  multiple?: boolean;
};

export default function UploadArea({
  onFilesSelected,
  multiple = true,
}: UploadAreaProps) {
  return (
    <input
      type="file"
      accept="image/*"
      multiple={multiple}
      onChange={(e) => {
        if (e.target.files) {
          onFilesSelected(e.target.files);
        }
      }}
    />
  );
}