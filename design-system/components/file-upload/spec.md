# File Upload

Added with reference to MUI and Ant Design. Supports both drag and drop and keyboard (Enter·Space) selection. Use with Progress for upload progress.

Built-in text is English. To show it in another language, pass `labels` with only the entries to change, for example `` labels={{ prompt: "파일을 끌어다 놓거나 눌러서 고른다", anyType: "모든 형식", maxSize: (mb) => `최대 ${mb}MB`, tooBig: (names, mb) => `${names}: ${mb}MB를 넘는다`, remove: (name) => `${name} 삭제` }} ``.

```pottery-rules
{
  "FileUpload": {
    "gap": "spacing.sm"
  }
}
```
