<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateRatingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'rating' => ['required', 'integer', 'between:1,5'],
        ];
    }

    public function messages(): array
    {
        return [
            'rating.required' => 'Nilai rating wajib diisi',
            'rating.integer' => 'Nilai rating harus berupa bilangan bulat 1 sampai 5',
            'rating.between' => 'Nilai rating harus antara 1 sampai 5',
        ];
    }
}
