<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Symfony\Component\HttpKernel\Exception\BadGatewayHttpException;

class CloudinaryService
{
    private function send(string $action, array $params, ?UploadedFile $file = null): array
    {
        $config = config('services.cloudinary');
        if (!$config['cloud'] || !$config['key'] || !$config['secret']) {
            throw new BadGatewayHttpException('Image service credentials are missing.');
        }
        $params['timestamp'] = time();
        ksort($params);
        $pairs = [];
        foreach ($params as $key => $value) {
            $pairs[] = $key.'='.$value;
        }
        $params['signature'] = sha1(implode('&', $pairs).$config['secret']);
        $params['api_key'] = $config['key'];
        $http = Http::connectTimeout(5)->timeout(20);
        $http = $file ? $http->attach('file', $file->getContent(), 'portrait.'.$file->extension()) : $http->asForm();
        $url = 'https://api.cloudinary.com/v1_1/'.rawurlencode($config['cloud']).'/image/'.$action;
        try {
            $response = $http->post($url, $params);
        } catch (\Illuminate\Http\Client\ConnectionException) {
            throw new BadGatewayHttpException('Image service unavailable.');
        }
        if (!$response->successful() || !is_array($response->json())) {
            throw new BadGatewayHttpException('Image service request failed.');
        }
        return $response->json();
    }

    public function upload(UploadedFile $file): array
    {
        $result = $this->send('upload', ['folder' => config('services.cloudinary.folder')], $file);
        if (empty($result['public_id']) || !str_starts_with($result['secure_url'] ?? '', 'https://')) {
            throw new BadGatewayHttpException('Invalid image service response.');
        }
        return $result;
    }

    public function delete(string $id): void
    {
        $result = $this->send('destroy', ['public_id' => $id]);
        if (!in_array($result['result'] ?? null, ['ok', 'not found'], true)) {
            throw new BadGatewayHttpException('Image removal failed.');
        }
    }
}
