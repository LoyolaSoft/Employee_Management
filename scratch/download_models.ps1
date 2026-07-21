$models = @(
    "ssd_mobilenetv1_model-weights_manifest.json",
    "ssd_mobilenetv1_model-shard1",
    "ssd_mobilenetv1_model-shard2",
    "face_landmark_68_model-weights_manifest.json",
    "face_landmark_68_model-shard1",
    "face_recognition_model-weights_manifest.json",
    "face_recognition_model-shard1",
    "face_recognition_model-shard2",
    "tiny_face_detector_model-weights_manifest.json",
    "tiny_face_detector_model-shard1"
)

$url = "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/"
$outDir = "e:\Task management\frontend\public\models"

if (!(Test-Path -Path $outDir)) {
    New-Item -ItemType Directory -Path $outDir
}

foreach ($model in $models) {
    Invoke-WebRequest -Uri "$url$model" -OutFile "$outDir\$model"
}
