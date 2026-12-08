param(
  [Parameter(Mandatory = $true)][string]$Source,
  [Parameter(Mandatory = $true)][string]$Output
)

Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead($Source)
try {
  $entry = $zip.GetEntry('xl/worksheets/sheet1.xml')
  if (-not $entry) { throw 'Worksheet xl/worksheets/sheet1.xml was not found.' }
  $reader = [System.IO.StreamReader]::new($entry.Open())
  try { [xml]$sheet = $reader.ReadToEnd() } finally { $reader.Dispose() }

  $ns = [System.Xml.XmlNamespaceManager]::new($sheet.NameTable)
  $ns.AddNamespace('x', 'http://schemas.openxmlformats.org/spreadsheetml/2006/main')
  $records = [System.Collections.Generic.List[object]]::new()
  foreach ($row in $sheet.SelectNodes('//x:sheetData/x:row', $ns)) {
    $rowNumber = [int]$row.r
    if ($rowNumber -lt 7) { continue }
    $cells = @{}
    foreach ($cell in $row.SelectNodes('x:c', $ns)) {
      $column = ($cell.r -replace '\d', '')
      $valueNode = $cell.SelectSingleNode('x:v', $ns)
      $cells[$column] = if ($valueNode) { [string]$valueNode.InnerText } else { '' }
    }
    if ([string]::IsNullOrWhiteSpace($cells['F'])) { continue }
    $records.Add([ordered]@{
      id = [int]$cells['B']
      category = $cells['D']
      partOfSpeech = $cells['G']
      word = $cells['F']
      pronunciation = $cells['H']
      meaning = $cells['I']
      example = $cells['J']
      translation = $cells['K']
    })
  }
  $records | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $Output -Encoding utf8
  Write-Output ("Converted {0} records to {1}" -f $records.Count, $Output)
} finally {
  $zip.Dispose()
}
