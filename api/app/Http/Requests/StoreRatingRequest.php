<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreRatingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'media_id' => ['required', 'integer', 'exists:media,id'],
            'rating' => ['required', 'integer', 'between:1,5'],
        ];
    }

    public function messages(): array
    {
        return [
            'media_id.required' => 'Media wajib dipilih',
            'media_id.integer' => 'ID media tidak valid',
            'media_id.exists' => 'Media tidak ditemukan',
            'rating.required' => 'Nilai rating wajib diisi',
            'rating.integer' => 'Nilai rating harus berupa bilangan bulat 1 sampai 5',
            'rating.between' => 'Nilai rating harus antara 1 sampai 5',
        ];
    }
}
